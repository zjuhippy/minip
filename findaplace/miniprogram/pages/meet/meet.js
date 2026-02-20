Page({
  data: {
    addresses: [''],
    loading: false,
    result: ''
  },

  onAddressInput(e) {
    const index = e.currentTarget.dataset.index;
    const value = e.detail.value;
    const addresses = [...this.data.addresses];
    addresses[index] = value;
    this.setData({ addresses });
  },

  onAddAddress() {
    if (this.data.addresses.length >= 10) {
      wx.showToast({
        title: '最多只能添加10个地址',
        icon: 'none'
      });
      return;
    }
    const addresses = [...this.data.addresses, ''];
    this.setData({ addresses });
  },

  onDeleteAddress(e) {
    const index = e.currentTarget.dataset.index;
    if (this.data.addresses.length <= 1) {
      return;
    }
    const addresses = this.data.addresses.filter((_, i) => i !== index);
    this.setData({ addresses });
  },

  onSubmit() {
    const validAddresses = this.data.addresses.filter(addr => addr.trim());

    if (validAddresses.length < 2) {
      wx.showToast({
        title: '请至少输入2个有效地址',
        icon: 'none'
      });
      return;
    }

    if (validAddresses.length > 10) {
      wx.showToast({
        title: '最多只能输入10个地址',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true, result: '' });

    wx.showLoading({
      title: '正在分析，请稍候...',
      mask: true
    });

    const prompt = `你是一个上海公共交通专家，熟悉上海的所有地铁网络。现在，有多个人要见面，他们都用地铁出行，请根据上海地铁路线图（ https://service.shmetro.com/axlcz/index.htm ）找出上海最适合他们会面的地点。他们分别住在上海市的：
${validAddresses.map(addr => addr).join('\n')}

请输出适合他们见面、对每个人来说都方便的的地铁站和附近的商业体。只需要根据最新地铁线路图输出一个最佳结果、每个地址出发的换乘方式和附近商业体建议，不需要任何其他信息或解释。`;

    console.log('开始调用云函数，prompt长度:', prompt.length);

    // 调用云函数，设置更长的超时时间
    wx.cloud.callFunction({
      name: 'deepseek',
      data: {
        prompt: prompt
      },
      timeout: 60000, // 60秒超时
      success: (res) => {
        wx.hideLoading();
        console.log('云函数返回成功:', res);
        if (res.result && res.result.reply) {
          this.setData({
            result: res.result.reply,
            loading: false
          });
        } else {
          this.setData({
            result: '未收到有效回复，请重试',
            loading: false
          });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('云函数调用失败:', err);
        console.error('错误详情:', JSON.stringify(err));

        let errorMsg = '请求失败，请重试';
        if (err.errMsg) {
          errorMsg += `\n\n错误信息: ${err.errMsg}`;
        }
        if (err.errCode) {
          errorMsg += `\n错误代码: ${err.errCode}`;
        }

        // 超时错误特别处理
        if (err.errCode === -504003 || err.errMsg && err.errMsg.includes('timeout')) {
          errorMsg += '\n\n提示：AI分析可能需要较长时间，请确保云函数超时时间设置为60秒以上';
        }

        this.setData({
          result: errorMsg,
          loading: false
        });

        wx.showToast({
          title: '请求失败，请查看结果详情',
          icon: 'none',
          duration: 3000
        });
      }
    });
  },

  onCopyResult() {
    if (!this.data.result) return;
    
    wx.setClipboardData({
      data: this.data.result,
      success: () => {
        wx.showToast({
          title: '复制成功',
          icon: 'success'
        });
      }
    });
  }
});
