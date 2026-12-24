/*!
 * HaoTian WebMCP & UCP v1.1 Agentic Commerce Bridge for 圖圖生酮蛋糕店 (tutu888.com.tw)
 * Version: 2.3.0 | Zero-dependency ES5/ES6 compatible
 */
(function () {
  'use strict';

  var BRIDGE_VERSION = '2.3.0';

  function needsDietaryConfirmation(query) {
        var q = String(query || '');
        if (typeof q.normalize === 'function') q = q.normalize('NFKC');
        q = q.toLowerCase().replace(/[\s\u200b-\u200d\uFEFF]+/g, '');
        if (/(過敏|过敏|不耐|不能|不可以|忌口|禁食|避開|避开|避免|排除|不含|不加|不吃|不使用|不用|不要|不放|沒有|没有|沒加|没加|無|无|純素|纯素|素食)/.test(q)) return true;
        var words = String(query || '').toLowerCase();
        if (typeof words.normalize === 'function') words = words.normalize('NFKC');
        return /\b(?:no|not|without|avoid(?:ing)?|exclud(?:e|ing)|free|allerg(?:y|ies|ic|en|ens)|intoleran\w*|vegan|vegetarian|safe)\b/i.test(words);
      }

  function registerModelContextTools(api) {
    try {
      if (typeof navigator !== 'undefined' && navigator.modelContext && typeof navigator.modelContext.registerTool === 'function') {
        navigator.modelContext.registerTool({
          name: 'tutu_list_catalog',
          description: '查詢圖圖 41 款甜點的公開品名、價格與成分資料；不是過敏或食材排除驗證。排除食材／過敏查詢回傳 dietary_confirmation_required，請先向店家確認配方及交叉接觸。',
          inputSchema: { type: 'object', properties: { category: { type: 'string' }, query: { type: 'string' } } },
          execute: function (args) { return Promise.resolve(api.listCatalog(args || {})); }
        });
        navigator.modelContext.registerTool({
          name: 'tutu_manage_cart',
          description: '新增甜點至訂購單、設定取貨或宅配方式與希望慶生到貨日，並取得含運總價與防偽檢核碼',
          inputSchema: {
            type: 'object',
            properties: {
              sku: { type: 'string' },
              qty: { type: 'integer' },
              fulfillMode: { type: 'string', enum: ['pickup', 'tainan_city', 'tainan_county', 'delivery'] },
              targetDate: { type: 'string', description: 'YYYY-MM-DD' }
            }
          },
          execute: function (args) { return Promise.resolve(api.applyAgentOrder(args || {})); }
        });
      }
    } catch (e) {}
  }

  window.initTutuWebMCP = function (hooks) {
    if (!hooks) return;
    var api = {
      version: BRIDGE_VERSION,
      merchantId: 'tutu-keto-bakery-tainan',
      ucpEndpoint: 'https://tutu888.com.tw/.well-known/ucp',
      llmsEndpoint: 'https://tutu888.com.tw/llms.txt',
      listCatalog: function (filter) {
        var opts = filter || {};
        var cat = opts.category || 'all';
        var q = String(opts.query || '').trim().toLowerCase();
        if (needsDietaryConfirmation(q) || needsDietaryConfirmation(cat)) {
          return { status: 'dietary_confirmation_required', message: '無法用關鍵字確認不含特定食材或是否適合過敏者。請先向店家確認配方及共用器具可能造成的交叉接觸，再決定是否訂購。', items: [], contact: '0933-242-093' };
        }
        return hooks.getCatalog().filter(function (it) {
          if (cat !== 'all' && it.cat !== cat) return false;
          if (!q) return true;
          return (it.id + ' ' + it.name + ' ' + it.spec + ' ' + it.ingredients).toLowerCase().indexOf(q) !== -1;
        });
      },
      getCartSummary: function () {
        return hooks.getSummary();
      },
      addToCart: function (sku, qty) {
        return hooks.addItem(sku, qty || 1);
      },
      clearCart: function () {
        return hooks.clearCart();
      },
      applyAgentOrder: function (payload) {
        return hooks.applyExternalOrder(payload || {});
      }
    };
    window.HaotianWebMCP = api;
    registerModelContextTools(api);
    return api;
  };
})();
