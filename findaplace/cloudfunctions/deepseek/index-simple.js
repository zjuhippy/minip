const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 使用环境变量或直接替换API密钥
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'YOUR_API_KEY_HERE';

const https = require('https');

function makeRequest(url, data) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: 443,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      res.on('end', () => {
        try {
          resolve(JSON.parse(responseData));
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(JSON.stringify(data));
    req.end();
  });
}

exports.main = async (event, context) => {
  const { prompt } = event;

  try {
    console.log('开始调用DeepSeek API, prompt长度:', prompt.length);

    const result = await makeRequest('https://api.deepseek.com/chat/completions', {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    console.log('DeepSeek API返回:', result);

    if (result.choices && result.choices[0]) {
      return {
        success: true,
        reply: result.choices[0].message.content
      };
    } else {
      throw new Error('未收到有效回复');
    }
  } catch (error) {
    console.error('DeepSeek API调用失败:', error);
    return {
      success: false,
      error: error.message,
      reply: `错误：${error.message}\n\n请检查：\n1. 云函数是否已部署\n2. API密钥是否正确配置\n3. 网络连接是否正常`
    };
  }
};
