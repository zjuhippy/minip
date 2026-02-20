# 上海地铁站推荐小程序 - 配置指南

## 问题排查步骤

### 1. 配置云开发环境

**第一步：创建云环境**
1. 打开微信开发者工具
2. 点击顶部工具栏的「云开发」按钮
3. 如果还没有云环境，点击「开通」创建一个新的云环境
4. 记录下环境ID（格式类似：`your-env-id`）

**第二步：配置环境ID**
1. 打开 `miniprogram/app.js` 文件
2. 找到第8行的 `env: "",`
3. 将你的环境ID填入，例如：
```javascript
env: "your-env-id",  // 替换为你的环境ID
```

### 2. 部署云函数

**第一步：安装依赖**
1. 在微信开发者工具中，右键点击 `cloudfunctions/deepseek` 文件夹
2. 选择「在终端中打开」
3. 在终端中执行：`npm install`
4. 或者直接在微信开发者工具中右键点击 `cloudfunctions/deepseek`，选择「上传并部署：云端安装依赖」

**第二步：上传云函数**
1. 右键点击 `cloudfunctions/deepseek` 文件夹
2. 选择「上传并部署：云端安装依赖」
3. 等待上传完成（可能需要几分钟）

### 3. 开通AI服务

**方法一：使用腾讯云混元大模型（推荐）**
1. 在云开发控制台（console.cloud.tencent.com）
2. 进入「云函数」→「deepseek」函数
3. 在「触发器」或「环境变量」中配置API密钥
4. 确保已开通腾讯云AI服务

**方法二：直接调用DeepSeek API**
修改 `cloudfunctions/deepseek/index.js` 文件：

```javascript
const cloud = require('wx-server-sdk');
const request = require('request-promise');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

exports.main = async (event, context) => {
  const { prompt } = event;

  try {
    const result = await request({
      url: 'https://api.deepseek.com/v1/chat/completions',
      method: 'POST',
      headers: {
        'Authorization': 'Bearer YOUR_DEEPSEEK_API_KEY',  // 替换为你的API Key
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    });

    const data = JSON.parse(result);
    return {
      success: true,
      reply: data.choices[0].message.content
    };
  } catch (error) {
    console.error('DeepSeek API调用失败:', error);
    return {
      success: false,
      error: error.message,
      reply: 'AI服务暂时不可用，请稍后重试。'
    };
  }
};
```

### 4. 测试步骤

1. 保存所有文件
2. 在微信开发者工具中点击「编译」
3. 在小程序中输入2个地址（如：人民广场、陆家嘴）
4. 点击「提交推荐」按钮
5. 查看控制台日志和返回结果

### 5. 常见错误及解决方案

**错误：`cloud function does not exist`**
- 解决：确保云函数已上传并部署成功

**错误：`Environment not found`**
- 解决：检查 `app.js` 中的环境ID是否正确

**错误：`errCode: -1` 或 `errCode: 60004`**
- 解决：检查网络连接，确保云开发服务可用

**错误：API调用失败**
- 解决：
  - 方法一：配置腾讯云AI服务权限
  - 方法二：使用DeepSeek官方API（需要获取API Key）

### 6. 快速验证

使用以下简单的测试来验证配置：

```javascript
// 在页面JS中临时添加测试代码
onLoad() {
  wx.cloud.callFunction({
    name: 'deepseek',
    data: {
      prompt: '测试：你是谁？'
    },
    success: (res) => {
      console.log('测试成功:', res);
    },
    fail: (err) => {
      console.log('测试失败:', err);
    }
  });
}
```

## 联系支持

如果仍然遇到问题，请查看：
1. 微信开发者工具控制台的错误日志
2. 云开发控制台的云函数日志
3. 网络请求面板中的详细信息
