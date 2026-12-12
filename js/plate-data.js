(function (global) {
  'use strict';

  const CarAtlas = (global.CarAtlas = global.CarAtlas || {});

  const PROVINCES = [
    {
      abbr: '京',
      name: '北京市',
      cities: {
        A: '北京市区（早期/中央及市属）', B: '北京市出租车', C: '北京市区', D: '北京警车/市区',
        E: '北京市区', F: '北京市区', G: '北京远郊区县', H: '北京市区', J: '北京市区',
        K: '北京市区', L: '北京市区', M: '北京市区', N: '北京市区', P: '北京市区',
        Q: '北京市区', Y: '北京远郊区县'
      },
      defaultCity: '北京市'
    },
    {
      abbr: '津',
      name: '天津市',
      cities: {
        A: '天津市区', B: '天津市区', C: '天津市区', D: '天津市区', E: '天津出租车',
        F: '天津市区', G: '天津市区', H: '天津市区', J: '天津市区', K: '天津市区',
        L: '天津市区', M: '天津市区', N: '天津市区', Q: '天津市区', R: '天津市区'
      },
      defaultCity: '天津市'
    },
    {
      abbr: '沪',
      name: '上海市',
      cities: {
        A: '上海市区', B: '上海市区', C: '上海郊区（外环以外）', D: '上海市区',
        E: '上海市区', F: '上海市区', G: '上海市区', H: '上海市区', J: '上海市区',
        K: '上海市区', L: '上海市区', M: '上海市区', N: '上海市区', R: '崇明/长兴/横沙'
      },
      defaultCity: '上海市'
    },
    {
      abbr: '渝',
      name: '重庆市',
      cities: {
        A: '重庆主城区', B: '重庆主城区', C: '永川区/渝西片区', D: '重庆主城区',
        F: '万州区/渝东北片区', G: '涪陵区/渝东南片区', H: '黔江区/渝东南片区'
      },
      defaultCity: '重庆市'
    },
    {
      abbr: '冀',
      name: '河北省',
      cities: {
        A: '石家庄市', B: '唐山市', C: '秦皇岛市', D: '邯郸市', E: '邢台市',
        F: '保定市', G: '张家口市', H: '承德市', J: '沧州市', R: '廊坊市', T: '衡水市'
      }
    },
    {
      abbr: '晋',
      name: '山西省',
      cities: {
        A: '太原市', B: '大同市', C: '阳泉市', D: '长治市', E: '晋城市',
        F: '朔州市', H: '忻州市', J: '吕梁市', K: '晋中市', L: '临汾市', M: '运城市'
      }
    },
    {
      abbr: '蒙',
      name: '内蒙古自治区',
      cities: {
        A: '呼和浩特市', B: '包头市', C: '乌海市', D: '赤峰市', E: '呼伦贝尔市',
        F: '兴安盟', G: '通辽市', H: '锡林郭勒盟', J: '乌兰察布市', K: '鄂尔多斯市',
        L: '巴彦淖尔市', M: '阿拉善盟'
      }
    },
    {
      abbr: '辽',
      name: '辽宁省',
      cities: {
        A: '沈阳市', B: '大连市', C: '鞍山市', D: '抚顺市', E: '本溪市',
        F: '丹东市', G: '锦州市', H: '营口市', J: '阜新市', K: '辽阳市',
        L: '盘锦市', M: '铁岭市', N: '朝阳市', P: '葫芦岛市'
      }
    },
    {
      abbr: '吉',
      name: '吉林省',
      cities: {
        A: '长春市', B: '吉林市', C: '四平市', D: '辽源市', E: '通化市',
        F: '白山市', G: '白城市', H: '延边朝鲜族自治州', J: '松原市', K: '长白山保护开发区'
      }
    },
    {
      abbr: '黑',
      name: '黑龙江省',
      cities: {
        A: '哈尔滨市', B: '齐齐哈尔市', C: '牡丹江市', D: '佳木斯市', E: '大庆市',
        F: '伊春市', G: '鸡西市', H: '鹤岗市', J: '双鸭山市', K: '七台河市',
        L: '松花江地区(哈尔滨)', M: '绥化市', N: '黑河市', P: '大兴安岭地区', R: '农垦系统'
      }
    },
    {
      abbr: '苏',
      name: '江苏省',
      cities: {
        A: '南京市', B: '无锡市', C: '徐州市', D: '常州市', E: '苏州市',
        F: '南通市', G: '连云港市', H: '淮安市', J: '盐城市', K: '扬州市',
        L: '镇江市', M: '泰州市', N: '宿迁市', U: '苏州市（增补）'
      }
    },
    {
      abbr: '浙',
      name: '浙江省',
      cities: {
        A: '杭州市', B: '宁波市', C: '温州市', D: '绍兴市', E: '湖州市',
        F: '嘉兴市', G: '金华市', H: '衢州市', J: '台州市', K: '丽水市', L: '舟山市'
      }
    },
    {
      abbr: '皖',
      name: '安徽省',
      cities: {
        A: '合肥市', B: '芜湖市', C: '蚌埠市', D: '淮南市', E: '马鞍山市',
        F: '淮北市', G: '铜陵市', H: '安庆市', J: '黄山市', K: '阜阳市',
        L: '宿州市', M: '滁州市', N: '六安市', P: '宣城市', Q: '巢湖（合肥）',
        R: '池州市', S: '亳州市'
      }
    },
    {
      abbr: '闽',
      name: '福建省',
      cities: {
        A: '福州市', B: '莆田市', C: '泉州市', D: '厦门市', E: '漳州市',
        F: '龙岩市', G: '三明市', H: '南平市', J: '宁德市', K: '省直机关 / 平潭'
      }
    },
    {
      abbr: '赣',
      name: '江西省',
      cities: {
        A: '南昌市', B: '赣州市', C: '宜春市', D: '吉安市', E: '上饶市',
        F: '抚州市', G: '九江市', H: '景德镇市', J: '萍乡市', K: '新余市', L: '鹰潭市', M: '南昌市（省直）'
      }
    },
    {
      abbr: '鲁',
      name: '山东省',
      cities: {
        A: '济南市', B: '青岛市', C: '淄博市', D: '枣庄市', E: '东营市',
        F: '烟台市', G: '潍坊市', H: '济宁市', J: '泰安市', K: '威海市',
        L: '日照市', M: '滨州市', N: '德州市', P: '聊城市', Q: '临沂市',
        R: '菏泽市', S: '莱芜（济南）', U: '青岛市（增补）', V: '潍坊市（增补）', Y: '烟台市（增补）'
      }
    },
    {
      abbr: '豫',
      name: '河南省',
      cities: {
        A: '郑州市', B: '开封市', C: '洛阳市', D: '平顶山市', E: '安阳市',
        F: '鹤壁市', G: '新乡市', H: '焦作市', J: '濮阳市', K: '许昌市',
        L: '漯河市', M: '三门峡市', N: '商丘市', P: '周口市', Q: '驻马店市',
        R: '南阳市', S: '信阳市', U: '济源市', V: '郑州市（增补）'
      }
    },
    {
      abbr: '鄂',
      name: '湖北省',
      cities: {
        A: '武汉市', B: '黄石市', C: '十堰市', D: '荆州市', E: '宜昌市',
        F: '襄阳市', G: '鄂州市', H: '荆门市', J: '黄冈市', K: '孝感市',
        L: '咸宁市', M: '仙桃市', N: '潜江市', P: '神农架林区', Q: '恩施土家族苗族自治州',
        R: '天门市', S: '随州市', W: '武汉市（增补）'
      }
    },
    {
      abbr: '湘',
      name: '湖南省',
      cities: {
        A: '长沙市', B: '株洲市', C: '湘潭市', D: '衡阳市', E: '邵阳市',
        F: '岳阳市', G: '张家界市', H: '益阳市', J: '常德市', K: '娄底市',
        L: '郴州市', M: '永州市', N: '怀化市', S: '省直机关', U: '湘西土家族苗族自治州'
      }
    },
    {
      abbr: '粤',
      name: '广东省',
      cities: {
        A: '广州市', B: '深圳市', C: '珠海市', D: '汕头市', E: '佛山市',
        F: '韶关市', G: '湛江市', H: '肇庆市', J: '江门市', K: '茂名市',
        L: '惠州市', M: '梅州市', N: '汕尾市', P: '河源市', Q: '阳江市',
        R: '清远市', S: '东莞市', T: '中山市', U: '潮州市', V: '揭阳市',
        W: '云浮市', X: '佛山顺德区', Y: '佛山南海区', Z: '港澳进入内地直通车辆'
      }
    },
    {
      abbr: '桂',
      name: '广西壮族自治区',
      cities: {
        A: '南宁市', B: '柳州市', C: '桂林市', D: '梧州市', E: '北海市',
        F: '崇左市', G: '来宾市', H: '桂林地区(已并入)', J: '贺州市', K: '玉林市',
        L: '百色市', M: '河池市', N: '钦州市', P: '防城港市', R: '贵港市'
      }
    },
    {
      abbr: '琼',
      name: '海南省',
      cities: {
        A: '海口市', B: '三亚市', C: '琼北（琼海/文昌等）', D: '琼南（五指山/东方等）', E: '洋浦经济开发区', F: '三沙市'
      }
    },
    {
      abbr: '川',
      name: '四川省',
      cities: {
        A: '成都市', B: '绵阳市', C: '自贡市', D: '攀枝花市', E: '泸州市',
        F: '德阳市', G: '成都市（增补）', H: '广元市', J: '遂宁市', K: '内江市',
        L: '乐山市', M: '资阳市', Q: '宜宾市', R: '南充市', S: '达州市',
        T: '雅安市', U: '阿坝藏族羌族自治州', V: '甘孜藏族自治州', W: '凉山彝族自治州',
        X: '广安市', Y: '巴中市', Z: '眉山市'
      }
    },
    {
      abbr: '贵',
      name: '贵州省',
      cities: {
        A: '贵阳市', B: '六盘水市', C: '遵义市', D: '铜仁市', E: '黔西南布依族苗族自治州',
        F: '毕节市', G: '安顺市', H: '黔东南苗族侗族自治州', J: '黔南布依族苗族自治州'
      }
    },
    {
      abbr: '云',
      name: '云南省',
      cities: {
        A: '昆明市', C: '昭通市', D: '曲靖市', E: '楚雄彝族自治州', F: '玉溪市',
        G: '红河哈尼族彝族自治州', H: '文山壮族苗族自治州', J: '普洱市', K: '西双版纳傣族自治州',
        L: '大理白族自治州', M: '保山市', N: '德宏傣族景颇族自治州', P: '丽江市',
        Q: '怒江傈僳族自治州', R: '迪庆藏族自治州', S: '临沧市'
      }
    },
    {
      abbr: '藏',
      name: '西藏自治区',
      cities: {
        A: '拉萨市', B: '昌都市', C: '山南市', D: '日喀则市', E: '那曲市',
        F: '阿里地区', G: '林芝市'
      }
    },
    {
      abbr: '陕',
      name: '陕西省',
      cities: {
        A: '西安市', B: '铜川市', C: '宝鸡市', D: '咸阳市', E: '渭南市',
        F: '汉中市', G: '安康市', H: '商洛市', J: '延安市', K: '榆林市',
        U: '西安市（增补）', V: '杨凌示范区'
      }
    },
    {
      abbr: '甘',
      name: '甘肃省',
      cities: {
        A: '兰州市', B: '嘉峪关市', C: '金昌市', D: '白银市', E: '天水市',
        F: '酒泉市', G: '张掖市', H: '武威市', J: '定西市', K: '陇南市',
        L: '平凉市', M: '庆阳市', N: '临夏回族自治州', P: '甘南藏族自治州'
      }
    },
    {
      abbr: '青',
      name: '青海省',
      cities: {
        A: '西宁市', B: '海东市', C: '海北藏族自治州', D: '黄南藏族自治州',
        E: '海南藏族自治州', F: '果洛藏族自治州', G: '玉树藏族自治州', H: '海西蒙古族藏族自治州'
      }
    },
    {
      abbr: '宁',
      name: '宁夏回族自治区',
      cities: {
        A: '银川市', B: '石嘴山市', C: '吴忠市', D: '固原市', E: '中卫市'
      }
    },
    {
      abbr: '新',
      name: '新疆维吾尔自治区',
      cities: {
        A: '乌鲁木齐市', B: '昌吉回族自治州', C: '石河子市', D: '奎屯市',
        E: '博尔塔拉蒙古自治州', F: '伊犁哈萨克自治州', G: '塔城地区', H: '阿勒泰地区',
        J: '克拉玛依市', K: '吐鲁番市', L: '哈密市', M: '巴音郭楞蒙古自治州',
        N: '阿克苏地区', P: '克孜勒苏柯尔克孜自治州', Q: '喀什地区', R: '和田地区'
      }
    }
  ];

  const PROVINCE_MAP = {};
  PROVINCES.forEach((p) => {
    PROVINCE_MAP[p.abbr] = p;
  });

  const INTERNATIONAL_CODES = [
    { code: 'D', countryId: 'DE', nameZh: '德国', meaning: 'Deutschland（德语：德国）', note: '欧盟蓝底白字车牌左侧印有 D' },
    { code: 'F', countryId: 'FR', nameZh: '法国', meaning: 'France（法语：法国）', note: '欧盟车牌左侧印有 F，右侧常带法国大区编号' },
    { code: 'I', countryId: 'IT', nameZh: '意大利', meaning: 'Italia（意大利语：意大利）', note: '欧盟车牌左侧印有 I，前牌照通常比后牌照小一号' },
    { code: 'UK', countryId: 'GB', nameZh: '英国', meaning: 'United Kingdom（英国，早期曾用 GB）', note: '英国车前牌白底黑字、后牌黄底黑字，非常醒目！' },
    { code: 'S', countryId: 'SE', nameZh: '瑞典', meaning: 'Sverige（瑞典语：瑞典）', note: '北欧经典白底黑字 3 字母 + 3 数字格式' },
    { code: 'CZ', countryId: 'CZ', nameZh: '捷克', meaning: 'Česko（捷克）', note: '欧盟车牌左侧印有 CZ' },
    { code: 'E', countryId: 'ES', nameZh: '西班牙', meaning: 'España（西班牙语：西班牙）', note: '欧盟车牌左侧印有 E' },
    { code: 'NL', countryId: 'NL', nameZh: '荷兰', meaning: 'Nederland（荷兰）', note: '荷兰乘用车牌照是亮眼的黄底黑字！' },
    { code: 'CH', countryId: 'CH', nameZh: '瑞士', meaning: 'Confœderatio Helvetica（拉丁语：瑞士联邦）', note: '白底黑字牌照左侧印有红底白十字国徽' },
    { code: 'A', countryId: 'AT', nameZh: '奥地利', meaning: 'Austria（奥地利）', note: '欧盟蓝底 A，中间印有红白红小国旗或州徽' },
    { code: 'PL', countryId: 'PL', nameZh: '波兰', meaning: 'Polska（波兰语：波兰）', note: '欧盟车牌左侧印有 PL' },
    { code: 'RUS', countryId: 'RU', nameZh: '俄罗斯', meaning: 'Russia（俄罗斯）', note: '白底黑字右侧印着小国旗和“RUS”及地区编号' },
    { code: 'JP', countryId: 'JP', nameZh: '日本', meaning: '日本各地名汉字车牌', note: '日本私家车为白底绿字（轻自动车 K-Car 是可爱的黄底黑字！）' },
    { code: 'KR', countryId: 'KR', nameZh: '韩国', meaning: '韩国韩文+数字车牌', note: '白底蓝边或白底黑字，左侧常带蓝条“KOR”' },
    { code: 'USA', countryId: 'US', nameZh: '美国', meaning: '各州主题艺术车牌', note: '美国 50 个州各有精美插画车牌（如加州金门、佛罗里达橘子）' },
    { code: 'AUS', countryId: 'AU', nameZh: '澳大利亚', meaning: '各州特色车牌', note: '各州颜色不同，常印着州名或口号' }
  ];

  function decodePlate(rawInput) {
    const clean = String(rawInput || '')
      .toUpperCase()
      .replace(/[\s·•\-_.]/g, '')
      .trim();

    if (!clean) {
      return { valid: false, normalized: '', message: '请输入车牌号，或点击下方省份简称快速组合。' };
    }

    // Diplomatic plates: 使XXXXXX or 领XXXXXX or X使XXXXXX
    if (/^[使领]/.test(clean) || /^[京沪粤].*[使领]$/.test(clean)) {
      return {
        valid: true,
        normalized: clean,
        province: '外交驻华机构',
        city: clean.includes('领') ? '外国驻华领事馆车辆' : '外国驻华大使馆车辆',
        plateType: '外交黑底白字车牌',
        plateStyle: 'black',
        tip: '黑底白字且带有红字“使”或“领”，代表外国驻华使领馆车辆！'
      };
    }

    const first = clean.charAt(0);
    const prov = PROVINCE_MAP[first];
    if (!prov) {
      return {
        valid: false,
        normalized: clean,
        message: `未识别的首字“${first}”。中国大陆民用牌照通常以省份简称开头（如 京、沪、粤、浙、苏、川 等）。`
      };
    }

    const letter = clean.charAt(1);
    const tail = clean.slice(2);
    const cityName = (letter && prov.cities[letter]) || prov.defaultCity || `${prov.name}（${letter || '待选择'}区）`;

    let plateStyle = 'blue';
    let plateType = '普通小型燃油车（蓝底白字）';
    let tip = '最常见的 7 位蓝牌照：第 1 个汉字代表省/直辖市，第 2 个字母代表地级市或区。';

    if (first === '粤' && letter === 'Z') {
      plateStyle = 'black';
      plateType = '港澳入出内地直通车（黑底白字）';
      tip = '“粤Z”车牌是香港或澳门往返广东的跨境车牌，尾字通常带“港”或“澳”，非常有特色！';
    } else if (/警$/.test(clean)) {
      plateStyle = 'white';
      plateType = '公安警用车辆（白底黑字红警）';
      tip = '白底黑字配红色“警”字，是警察叔叔执行公务的车辆。';
    } else if (tail.length >= 6 && /^[DF]/.test(tail)) {
      plateStyle = 'green';
      const isPureEV = tail.startsWith('D');
      plateType = isPureEV
        ? '新能源纯电动汽车（渐绿底黑字 · D）'
        : '新能源插电混动/增程汽车（渐绿底黑字 · F）';
      tip = isPureEV
        ? '小知识：8 位渐变绿牌里“D”打头代表纯电动车（不烧油只充电）！'
        : '小知识：8 位渐变绿牌里“F”打头代表插电混动或增程式电动车（既能充电也能加油）！';
    } else if (tail.length >= 6 && /[DF]$/.test(tail)) {
      plateStyle = 'green-yellow';
      plateType = '大型新能源客车/货车（黄绿双拼牌）';
      tip = '公交车和大货车如果使用新能源，车牌是左边黄色、右边绿色的双拼底！';
    } else if (tail.length >= 6) {
      plateStyle = 'green';
      plateType = '新能源绿牌（8 位）';
      tip = '新能源车牌一共有 8 位字符，比普通蓝牌多 1 位！';
    }

    return {
      valid: true,
      normalized: clean,
      province: prov.name,
      abbr: prov.abbr,
      letter: letter || '',
      city: cityName,
      plateType: plateType,
      plateStyle: plateStyle,
      tip: tip
    };
  }

  CarAtlas.PLATES = {
    PROVINCES: PROVINCES,
    PROVINCE_MAP: PROVINCE_MAP,
    INTERNATIONAL_CODES: INTERNATIONAL_CODES,
    decodePlate: decodePlate
  };
})(window);
