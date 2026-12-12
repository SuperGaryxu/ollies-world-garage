#!/usr/bin/env python3
"""
Builds /Users/edy/.gemini/antigravity/scratch/world-car-atlas/js/atlas-data.js
from:
  1. filippofilip95/car-logos-dataset (435 real official logos)
  2. Wikidata SPARQL (global active + defunct + obscure automobile manufacturers)
  3. Wikidata SPARQL + Wikimedia Commons API (real car models & real car photos)
"""

import json
import os
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
CACHE_DIR = Path(__file__).resolve().parent / ".cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)
OUT_JS = BASE_DIR / "js" / "atlas-data.js"

UA = "WorldCarAtlasBot/1.0 (https://github.com/world-car-atlas; educational project)"

# Historical / regional code normalization -> modern sovereign ISO-2 code + optional eraNote
COUNTRY_NORMALIZE = {
    "DD": ("DE", "前东德"),
    "SU": ("RU", "前苏联"),
    "CS": ("CZ", "前捷克斯洛伐克"),
    "YU": ("RS", "前南斯拉夫"),
    "TW": ("CN", "中国台湾"),
    "HK": ("CN", "中国香港"),
    "UK": ("GB", None),
}

# Curated fallback country overrides (for car-logos-dataset entries whose country/Wikidata P17 is missing/ambiguous)
BRAND_COUNTRY_OVERRIDE = {
    "abt": "DE", "apollo": "DE", "aria": "US", "arrinera": "PL", "aspark": "JP",
    "ats": "IT", "auburn": "US", "autobacs": "JP", "avatr": "CN", "axon": "GB",
    "bac": "GB", "beiben": "CN", "bowler": "GB", "camc": "CN", "caparo": "GB",
    "cole": "US", "devalliet": "FR", "dina": "MX", "drako": "US", "edag": "DE",
    "elfin": "AU", "englon": "CN", "eterniti": "GB", "fioravanti": "IT", "foden": "GB",
    "gac-group": "CN", "grinnall": "GB", "hennessey": "US", "hofele": "DE",
    "hommell": "FR", "hongyan": "CN", "icar": "CN", "inkas": "CA", "iso": "IT",
    "jawa": "CZ", "jba-motors": "GB", "karlmann-king": "CN", "keating": "GB",
    "livan": "CN", "lloyd": "DE", "lobini": "BR", "mansory": "DE", "mazzanti": "IT",
    "mev": "GB", "mhero": "CN", "nevs": "SE", "nikola": "US", "nissan-nismo": "JP",
    "oshkosh": "US", "paccar": "US", "panoz": "US", "premier": "IN", "prodrive": "GB",
    "puritalia": "IT", "radical": "GB", "rimac": "HR", "rossion": "US", "sany": "CN",
    "sev": "US", "shacman": "CN", "sitrak": "CN", "spania-gta": "ES", "spirra": "KR",
    "sterling": "US", "suffolk": "GB", "tauro": "ES", "trion": "US", "troller": "BR",
    "ud": "JP", "ultima": "GB", "vandenbrink": "NL", "wiesmann": "DE",
    "willys-overland": "US", "workhorse": "US", "xcmg": "CN", "zarooq-motors": "AE",
    # Extra common ones from Wikidata ambiguities
    "bugatti": "FR", "smart": "DE", "mini": "GB", "rolls-royce": "GB", "bentley": "GB",
    "lamborghini": "IT", "opel": "DE", "vauxhall": "GB", "skoda": "CZ", "seat": "ES",
    "cupra": "ES", "dacia": "RO", "volvo": "SE", "polestar": "SE", "lotus": "GB",
    "mg": "GB", "ds": "FR", "alpine": "FR", "saab": "SE", "holden": "AU",
    "daewoo": "KR", "samsung": "KR", "renault-korea": "KR", "kg-mobility": "KR",
    "ssangyong": "KR", "delorean": "US", "hummer": "US", "scion": "US", "saturn": "US",
    "pontiac": "US", "oldsmobile": "US", "plymouth": "US", "mercury": "US",
    "studebaker": "US", "packard": "US", "duesenberg": "US", "hudson": "US",
    "nash": "US", "amc": "US", "rambler": "US", "kaiser": "US", "cord": "US",
    "maybach": "DE", "borgward": "DE", "horch": "DE", "dkw": "DE", "nsu": "DE",
    "wanderer": "DE", "trabant": "DE", "wartburg": "DE", "barkas": "DE", "glas": "DE",
    "lancia": "IT", "autobianchi": "IT", "de-tomaso": "IT", "innocenti": "IT",
    "pagani": "IT", "maserati": "IT", "alfa-romeo": "IT", "fiat": "IT",
    "simca": "FR", "panhard": "FR", "talbot": "FR", "facel-vega": "FR", "matra": "FR",
    "delahaye": "FR", "delage": "FR", "voisin": "FR", "venturi": "FR",
    "austin": "GB", "morris": "GB", "rover": "GB", "triumph": "GB", "wolseley": "GB",
    "riley": "GB", "hillman": "GB", "sunbeam": "GB", "tvr": "GB", "morgan": "GB",
    "caterham": "GB", "noble": "GB", "bristol": "GB", "jensen": "GB", "alvis": "GB",
    "prince": "JP", "datsun": "JP", "daihatsu": "JP", "isuzu": "JP", "hino": "JP",
    "mitsuoka": "JP", "tommykaira": "JP", "dome": "JP",
    "lada": "RU", "vaz": "RU", "moskvitch": "RU", "gaz": "RU", "uaz": "RU", "zil": "RU",
    "marussia": "RU", "aurus": "RU", "zaz": "UA", "luaz": "UA",
    "tatra": "CZ", "praga": "CZ", "aero": "CZ", "laurin-klement": "CZ",
    "spyker": "NL", "daf": "NL", "donkervoort": "NL",
    "fso": "PL", "fsm": "PL", "syrena": "PL", "warszawa": "PL",
    "zastava": "RS", "yugo": "RS",
    "proton": "MY", "perodua": "MY",
    "tata": "IN", "mahindra": "IN", "hindustan": "IN", "force-motors": "IN",
    "vinfast": "VN", "togg": "TR", "anadol": "TR", "ikco": "IR", "saipa": "IR",
    "luxgen": "CN", "zeekr": "CN", "lynk-co": "CN", "aito": "CN", "aion": "CN",
    "yangwang": "CN", "fangchengbao": "CN", "denza": "CN", "leapmotor": "CN",
    "voyah": "CN", "arcfox": "CN", "qoros": "CN", "zotye": "CN", "brilliance": "CN",
    "weltmeister": "CN", "hiphi": "CN", "jiyue": "CN", "lifan": "CN", "haima": "CN",
    "changan": "CN", "chery": "CN", "great-wall": "CN", "haval": "CN", "tank": "CN",
    "wey": "CN", "ora": "CN", "gac": "CN", "trumpchi": "CN", "saic": "CN", "roewe": "CN",
    "maxus": "CN", "faw": "CN", "bestune": "CN", "dongfeng": "CN", "baic": "CN",
    "jac": "CN", "seres": "CN", "neta": "CN", "xiaomi": "CN",
    "koenigsegg": "SE", "fisker": "US", "lucid": "US", "rivian": "US",
    "polaris": "US", "karma": "US", "pininfarina": "IT", "bertone": "IT",
    "italdesign": "IT", "gumpert": "DE", "ruf": "DE", "alpina": "DE",
    "zenvo": "DK", "ktm": "AT", "steyr": "AT", "puch": "AT", "magna-steyr": "AT",
    "rinspeed": "CH", "monteverdi": "CH", "hispanosuiza": "ES", "hispano-suiza": "ES",
    "pegaso": "ES", "gilbern": "GB", "ginetta": "GB", "marcos": "GB",
    "gurgel": "BR", "puma": "BR", "bricklin": "CA", "mclaughlin": "CA",
    "minerva": "BE", "imperia": "BE", "gillet": "BE",
    "fisker-automotive": "US", "studebaker": "US", "crosley": "US", "tucker": "US",
    "checker": "US", "vector": "US", "saleen": "US", "shelby": "US", "ssc": "US",
    "czinger": "US", "faraday-future": "US", "canoo": "US", "lordstown": "US",
    "scammell": "GB", "relaint": "GB", "reliant": "GB", "vanden-plas": "GB",
    "triumph-motor-company": "GB", "singer": "GB", "lanchester": "GB",
    "humber": "GB", "standard": "GB", "daimler": "GB", "armstrong-siddeley": "GB",
    "crossley": "GB", "lagonda": "GB", "frazer-nash": "GB", "healey": "GB",
    "austin-healey": "GB", "allard": "GB", "jowett": "GB", "bond": "GB",
    "marcus": "AT", "isotta-fraschini": "IT", "lancia": "IT", "osca": "IT",
    "bizzarrini": "IT", "cisitalia": "IT", "moretti": "IT", "siata": "IT",
    "abarth": "IT", "dallara": "IT", "spykers": "NL", "burton": "NL",
    "aro": "RO", "oltcit": "RO", "troller": "BR", "marcopolo": "BR",
    "belgee": "BY", "maz": "BY", "belaz": "BY", "kr-az": "UA", "kraz": "UA",
    "iveco": "IT", "man": "DE", "scania": "SE", "kenworth": "US", "peterbilt": "US",
    "mack": "US", "freightliner": "US", "western-star": "US", "navistar": "US",
    "kamaz": "RU", "ural": "RU", "mazda": "JP", "subaru": "JP", "toyota": "JP",
    "honda": "JP", "nissan": "JP", "lexus": "JP", "infiniti": "JP", "acura": "US",
    "mitsubishi": "JP", "suzuki": "JP", "scion": "US", "ram": "US", "gmc": "US",
    "ford": "US", "chevrolet": "US", "cadillac": "US", "buick": "US", "chrysler": "US",
    "dodge": "US", "jeep": "US", "lincoln": "US", "tesla": "US", "corvette": "US",
    "mercedes-benz": "DE", "bmw": "DE", "audi": "DE", "volkswagen": "DE",
    "porsche": "DE", "ferrari": "IT", "peugeot": "FR", "renault": "FR", "citroen": "FR",
    "hyundai": "KR", "kia": "KR", "genesis": "KR", "byd": "CN", "geely": "CN",
    "hongqi": "CN", "nio": "CN", "li-auto": "CN", "xpeng": "CN", "wuling": "CN",
    "jaguar": "GB", "land-rover": "GB", "aston-martin": "GB", "mclaren": "GB",
}

# Curated Mainland-standard Chinese names (avoids Hong Kong / Taiwan variants like 凌志/賓士/福斯)
NAME_ZH_OVERRIDE = {
    "Toyota": "丰田", "Honda": "本田", "Lexus": "雷克萨斯", "Nissan": "日产",
    "Mazda": "马自达", "Subaru": "斯巴鲁", "Mitsubishi": "三菱", "Suzuki": "铃木",
    "Infiniti": "英菲尼迪", "Acura": "讴歌", "Daihatsu": "大发", "Isuzu": "五十铃",
    "Hino": "日野", "Datsun": "达特桑", "Mitsuoka": "光冈", "Prince": "王子汽车",
    "Scion": "赛恩", "Aspark": "Aspark", "UD": "UD卡车",
    "Mercedes-Benz": "梅赛德斯-奔驰", "BMW": "宝马", "Audi": "奥迪", "Volkswagen": "大众",
    "Porsche": "保时捷", "Maybach": "迈巴赫", "Opel": "欧宝", "Smart": "精灵 (smart)",
    "Borgward": "宝沃", "Horch": "霍希", "DKW": "小奇迹 (DKW)", "NSU": "NSU",
    "Trabant": "特拉贝特", "Wartburg": "瓦特堡", "Barkas": "巴尔卡斯",
    "Wanderer": "漫游者", "Auto Union": "汽车联盟", "Wiesmann": "威兹曼",
    "Alpina": "阿尔宾娜", "RUF": "如虎 (RUF)", "Gumpert": "贡佩尔特", "Glas": "格拉斯",
    "Lloyd": "劳埃德", "Apollo": "太阳神 (Apollo)", "ABT": "ABT",
    "BYD": "比亚迪", "Hongqi": "红旗", "NIO": "蔚来", "Li Auto": "理想",
    "XPeng": "小鹏", "Xiaomi": "小米汽车", "Geely": "吉利", "Wuling": "五菱",
    "Zeekr": "极氪", "Lynk & Co": "领克", "AITO": "问界", "Aion": "广汽埃安",
    "AVATR": "阿维塔", "Yangwang": "仰望", "Denza": "腾势", "Fangchengbao": "方程豹",
    "Leapmotor": "零跑", "Voyah": "岚图", "Arcfox": "极狐", "MHERO": "猛士",
    "iCAR": "奇瑞 iCAR", "Chery": "奇瑞", "Changan": "长安", "Great Wall": "长城",
    "Haval": "哈弗", "Tank": "坦克", "WEY": "魏牌", "ORA": "欧拉",
    "Trumpchi": "广汽传祺", "GAC Group": "广汽集团", "Roewe": "荣威", "Maxus": "上汽大通",
    "BAIC": "北汽", "FAW": "一汽", "Bestune": "奔腾", "Dongfeng": "东风",
    "JAC": "江淮", "Neta": "哪吒", "Qoros": "观致", "Zotye": "众泰",
    "Brilliance": "华晨中华", "Luxgen": "纳智捷", "Lifan": "力帆", "Haima": "海马",
    "Weltmeister": "威马", "HiPhi": "高合", "Jiyue": "极越", "Livan": "睿蓝",
    "Englon": "英伦汽车", "Aiways": "爱驰", "Seres": "赛力斯",
    "Ferrari": "法拉利", "Lamborghini": "兰博基尼", "Maserati": "玛莎拉蒂",
    "Alfa Romeo": "阿尔法·罗密欧", "Fiat": "菲亚特", "Lancia": "蓝旗亚",
    "Pagani": "帕加尼", "Abarth": "阿巴斯", "Autobianchi": "奥托比安奇",
    "De Tomaso": "德·托马索", "Innocenti": "伊诺森蒂", "Iso": "伊索 (Iso)",
    "Pininfarina": "宾尼法利纳", "Bertone": "博通", "Bizzarrini": "比扎里尼",
    "Dallara": "达拉拉", "Mazzanti": "马赞蒂", "Iveco": "依维柯",
    "Ford": "福特", "Tesla": "特斯拉", "Chevrolet": "雪佛兰", "Jeep": "Jeep (吉普)",
    "Cadillac": "凯迪拉克", "Buick": "别克", "Dodge": "道奇", "Chrysler": "克莱斯勒",
    "Lincoln": "林肯", "GMC": "GMC", "RAM": "RAM (公羊)", "Rivian": "Rivian",
    "Lucid": "Lucid", "Pontiac": "庞蒂亚克", "Oldsmobile": "奥兹莫比尔",
    "Saturn": "土星", "Plymouth": "普利茅斯", "Mercury": "水星", "Hummer": "悍马",
    "DeLorean": "德罗宁", "Studebaker": "斯图贝克", "Packard": "帕卡德",
    "Duesenberg": "杜森伯格", "Hudson": "哈德逊", "Nash": "纳什", "AMC": "美国汽车 (AMC)",
    "Tucker": "塔克", "Auburn": "奥本", "Cord": "科德", "Hennessey": "轩尼诗",
    "Saleen": "赛麟", "Shelby": "谢尔比", "Fisker": "菲斯克", "Willys-Overland": "威利斯",
    "Rolls-Royce": "劳斯莱斯", "Bentley": "宾利", "Land Rover": "路虎",
    "Aston Martin": "阿斯顿·马丁", "Jaguar": "捷豹", "MINI": "MINI (迷你)",
    "McLaren": "迈凯伦", "Lotus": "路特斯", "MG": "名爵 (MG)",
    "Vauxhall": "沃克斯豪尔", "Rover": "罗孚", "Austin": "奥斯汀",
    "Morris": "莫里斯", "Triumph": "凯旋", "TVR": "TVR", "Morgan": "摩根",
    "Caterham": "卡特汉姆", "Ariel": "艾瑞欧", "BAC": "BAC", "Radical": "Radical",
    "Bristol": "布里斯托尔", "Jensen": "詹森", "Alvis": "阿尔维斯",
    "Noble": "诺贝尔 (Noble)", "Sunbeam": "太阳光", "Hillman": "希尔曼",
    "Wolseley": "沃尔斯利", "Riley": "莱利", "Reliant": "瑞兰特",
    "Bugatti": "布加迪", "Peugeot": "标致", "Citroën": "雪铁龙", "Citroen": "雪铁龙",
    "Renault": "雷诺", "Alpine": "阿尔派 (Alpine)", "DS": "DS",
    "Simca": "西姆卡", "Panhard": "潘哈德", "Talbot": "塔尔博特", "Matra": "马特拉",
    "Facel Vega": "法塞尔·维加", "Delahaye": "德拉哈耶", "Delage": "德拉热",
    "Venturi": "文图瑞", "Aixam": "艾克森", "Ligier": "利吉尔",
    "Hyundai": "现代", "Kia": "起亚", "Genesis": "捷尼赛思",
    "Daewoo": "大宇", "SsangYong": "双龙", "KG Mobility": "KGM (原双龙)",
    "Volvo": "沃尔沃", "Koenigsegg": "柯尼塞格", "Saab": "萨博",
    "Polestar": "极星", "NEVS": "国能汽车 (NEVS)", "Scania": "斯堪尼亚",
    "Škoda": "斯柯达", "Skoda": "斯柯达", "Tatra": "太脱拉 (塔特拉)",
    "Praga": "布拉格 (Praga)", "Jawa": "佳娃 (Jawa)", "Laurin & Klement": "劳林-克莱门特",
    "SEAT": "西雅特", "Cupra": "Cupra", "Hispano-Suiza": "西斯帕诺-苏伊扎",
    "Pegaso": "飞马 (Pegaso)", "Spania GTA": "Spania GTA",
    "Dacia": "达契亚", "ARO": "ARO", "Oltcit": "Oltcit",
    "Lada": "拉达", "AvtoVAZ": "伏尔加汽车 (AvtoVAZ)", "GAZ": "高尔基 (GAZ / 伏尔加)",
    "UAZ": "瓦滋 (UAZ)", "Moskvitch": "莫斯科人", "ZIL": "吉尔 (ZIL)",
    "Marussia": "玛鲁西亚", "Aurus": "阿鲁斯", "Kamaz": "卡玛斯",
    "ZAZ": "扎波罗热 (ZAZ)", "Holden": "霍顿", "Elfin": "埃尔芬",
    "Spyker": "世爵", "DAF": "达夫", "Donkervoort": "东克尔沃特",
    "Rimac": "锐马克", "Tata": "塔塔", "Mahindra": "马恒达",
    "Hindustan": "印度斯坦", "Premier": "普米尔", "Proton": "宝腾", "Perodua": "第二国产车",
    "VinFast": "VinFast", "Togg": "Togg", "IKCO": "伊朗霍德罗", "SAIPA": "塞帕",
    "FSO": "FSO", "Arrinera": "Arrinera", "Zastava": "扎斯塔瓦 (Yugo)",
    "Zenvo": "Zenvo", "KTM": "KTM", "Magna Steyr": "麦格纳斯太尔",
    "Puch": "普赫", "Rinspeed": "Rinspeed", "Monteverdi": "蒙特威尔第",
    "Troller": "Troller", "Gurgel": "Gurgel", "DINA": "DINA", "Bricklin": "布里克林",
    "Minerva": "密涅瓦", "Gillet": "吉列特", "Zarooq Motors": "Zarooq",
}

# Comprehensive Country Catalog
COUNTRY_META = {
    "US": ("美国", "United States", "americas", "华盛顿", "美国国旗的 13 道红白条纹代表建国时的 13 个州，50 颗星代表现在的 50 个州。", "大排量肌肉跑车、全尺寸皮卡、底特律百年工业与硅谷新能源的故乡。"),
    "CN": ("中国", "China", "asia", "北京", "红色旗面象征热情与希望，大五角星代表核心力量，四颗小星环绕闪耀。", "全球最大汽车市场，在纯电、混动、智能驾驶和国宾礼宾车领域领跑世界。"),
    "GB": ("英国", "United Kingdom", "europe", "伦敦", "米字旗由英格兰红十字、苏格兰白叉和爱尔兰红叉叠加组成。", "皇室顶级手工豪车（劳斯莱斯、宾利）与优雅绅士跑车、硬派越野的发源地。"),
    "DE": ("德国", "Germany", "europe", "柏林", "黑、红、金三色横条象征勇敢、热情与光明。", "现代汽车的诞生地，从奔驰、保时捷到前东德经典特拉贝特都有深厚工业传奇。"),
    "IT": ("意大利", "Italy", "europe", "罗马", "绿、白、红三色竖条象征希望、信念与热情。", "世界超级跑车圣地，法拉利、兰博基尼、帕加尼与经典设计师工作坊云集。"),
    "JP": ("日本", "Japan", "asia", "东京", "白底象征纯洁正直，红太阳（日之丸）象征太阳升起的地方。", "以极致可靠的家用车、省油混动技术以及迷人的 JDM 经典跑车闻名全球。"),
    "FR": ("法国", "France", "europe", "巴黎", "蓝、白、红三色竖条象征自由、平等、博爱。", "既有天马行空的浪漫国民车（2CV、DS），也创造了速度极客神兽布加迪。"),
    "KR": ("韩国", "South Korea", "asia", "首尔", "白底中央是红蓝太极圆，四角分布乾、坤、坎、离四个黑色八卦。", "现代、起亚与捷尼赛思飞速崛起，大宇、双龙也曾书写独特汽车历史。"),
    "SE": ("瑞典", "Sweden", "europe", "斯德哥尔摩", "蓝底黄十字叫做“北欧十字”，蓝色像湖泊天空，金色像温暖阳光。", "以极致安全著称的沃尔沃、航空血统已停产名牌萨博，以及手工超跑柯尼塞格。"),
    "RU": ("俄罗斯", "Russia", "europe", "莫斯科", "白、蓝、红三色横条分别代表高尚、忠诚与勇气。", "拥有前苏联与俄罗斯硬朗耐寒的国民车拉达、伏尔加、莫斯科人与越野瓦滋。"),
    "ES": ("西班牙", "Spain", "europe", "马德里", "红黄红横条搭配西班牙国徽，黄色象征黄金阳光与热情。", "既有大众集团下的运动品牌西雅特与 Cupra，也有百年传奇豪车西斯帕诺-苏伊扎。"),
    "CZ": ("捷克", "Czechia", "europe", "布拉格", "上白下红搭配左侧深蓝三角形，简洁稳重。", "拥有百年以上历史的斯柯达与风冷后置发动机传奇太脱拉（Tatra）。"),
    "IN": ("印度", "India", "asia", "新德里", "橙、白、绿三色配中央 24 根辐条的蓝色法轮。", "以塔塔和马恒达为代表，还曾拥有经典复古的印度斯坦大使轿车。"),
    "NL": ("荷兰", "Netherlands", "europe", "阿姆斯特丹", "红、白、蓝三色横条是世界上最古老的三色旗之一。", "诞生了手工超跑世爵、轻量化跑车东克尔沃特以及著名的达夫商用车与小车。"),
    "AU": ("澳大利亚", "Australia", "other", "堪培拉", "深蓝底色左上角为英国米字旗，右侧绘有南十字星座和七角星。", "澳洲国民品牌霍顿（Holden）曾是南半球硬派后驱轿车与皮卡的象征。"),
    "PL": ("波兰", "Poland", "europe", "华沙", "上白下红，白色象征纯洁和平，红色象征热血与勇气。", "曾制造 FSO 波罗乃兹、华沙等国民车，近年也推出概念超跑 Arrinera。"),
    "RO": ("罗马尼亚", "Romania", "europe", "布加勒斯特", "蓝、黄、红三色竖条象征自由、正义与博爱。", "国民品牌达契亚（Dacia）畅销欧洲，硬派越野 ARO 也曾出口多国。"),
    "UA": ("乌克兰", "Ukraine", "europe", "基辅", "上蓝下黄，象征晴朗蓝天下的金黄色麦田。", "拥有历史悠久的扎波罗热小车厂 ZAZ（扎波罗热人）和越野车厂 LuAZ。"),
    "CA": ("加拿大", "Canada", "americas", "渥太华", "红白红竖条，正中央是一片鲜红的 11 角枫叶。", "北美重要汽车制造与装甲特种车、个性跑车（如经典欧翼砖块车 Bricklin）基地。"),
    "BR": ("巴西", "Brazil", "americas", "巴西利亚", "绿底黄菱形代表森林与黄金，中间蓝色星空写着“秩序与进步”。", "南美最大汽车国，曾诞生 Gurgel、Puma 跑车与硬派越野 Troller。"),
    "AT": ("奥地利", "Austria", "europe", "维也纳", "红白红三色横条是世界最古老国旗设计之一。", "斯太尔、普赫（曾共同开发奔驰大G）以及造出极客跑车 X-Bow 的 KTM。"),
    "CH": ("瑞士", "Switzerland", "europe", "伯尔尼", "正红底色中央一个端正的白十字（正方形比例著名）。", "虽以钟表闻名，也诞生过豪华跑车蒙特威尔第和脑洞概念车厂 Rinspeed。"),
    "BE": ("比利时", "Belgium", "europe", "布鲁塞尔", "黑、黄、红三色竖条象征力量与团结。", "百年前曾拥有媲美劳斯莱斯的密涅瓦（Minerva），现代也有手工跑车吉列特。"),
    "MY": ("马来西亚", "Malaysia", "asia", "吉隆坡", "14 道红白条纹配蓝底弯月与 14 角星。", "东南亚重要造车国，拥有国民品牌宝腾（Proton）与第二国产车（Perodua）。"),
    "IR": ("伊朗", "Iran", "asia", "德黑兰", "绿、白、红横条中央为红色国徽，白条边缘有装饰纹。", "中东最大的自主汽车生产国，代表品牌为伊朗霍德罗（IKCO）与塞帕（SAIPA）。"),
    "TR": ("土耳其", "Turkey", "asia", "安卡拉", "鲜红旗面配白色新月与五角星。", "早期曾生产玻璃纤维国民车 Anadol，如今推出全新自主纯电品牌 Togg。"),
    "VN": ("越南", "Vietnam", "asia", "河内", "红底中央有一颗大金星。", "凭借新兴电动车品牌 VinFast 迅速进军全球市场。"),
    "DK": ("丹麦", "Denmark", "europe", "哥本哈根", "红底白色北欧十字（丹麦国旗是世界上最古老仍在使用的国旗）。", "打造出拥有会随弯道摆动尾翼的顶级手工超跑 Zenvo。"),
    "HR": ("克罗地亚", "Croatia", "europe", "萨格勒布", "红、白、蓝三色横条配中央红白棋盘格盾牌国徽。", "诞生了惊艳全球的纯电超跑魔王锐马克（Rimac），并执掌布加迪合资公司。"),
    "RS": ("塞尔维亚", "Serbia", "europe", "贝尔格莱德", "红、蓝、白三色横条搭配双头鹰国徽。", "前南斯拉夫时期著名的扎斯塔瓦（Zastava）和出口美国的 Yugo 小车源自于此。"),
    "MX": ("墨西哥", "Mexico", "americas", "墨西哥城", "绿、白、红三色竖条中央绘有雄鹰叼蛇立于仙人掌上的国徽。", "北美重要的汽车生产基地，拥有著名客货车品牌 DINA 与手工跑车 VUHL。"),
    "AE": ("阿联酋", "United Arab Emirates", "asia", "阿布扎比", "绿、白、黑三色横条配左侧红色竖条。", "迪拜与阿布扎比汇聚全球超跑，也催生了本土超跑品牌 Zarooq 与 W Motors。"),
    "LV": ("拉脱维亚", "Latvia", "europe", "里加", "深红底色中间一道窄窄的白色横条。", "拥有专门制造防弹豪华越野车的独特品牌 Dartz（达兹）。"),
    "FI": ("芬兰", "Finland", "europe", "赫尔辛基", "白底蓝色北欧十字，代表白雪与千湖之国。", "以极端冰雪测试和精密代工闻名的北欧国家，曾孵化 Valmet 与 Toroidion。"),
    "GR": ("希腊", "Greece", "europe", "雅典", "蓝白九道横条配左上角白十字，象征爱琴海的蓝天与浪花。", "曾诞生主打三轮小车和城市轻型车的 Attica、Namco Pony 与超跑 Chaos。"),
    "BY": ("白俄罗斯", "Belarus", "europe", "明斯克", "红绿横条配左侧传统红白民族织锦图案。", "以造出全球最大矿山巨无霸卡车别拉斯（BelAZ）和玛斯（MAZ）闻名。"),
    "MA": ("摩洛哥", "Morocco", "other", "拉巴特", "鲜红旗面中央是一颗绿色五角交织星。", "北非汽车工业中心，诞生了中非越野与新能源探索品牌 Laraki 与 Neo。"),
    "ZA": ("南非", "South Africa", "other", "比勒陀利亚", "六色拼接成优雅的“Y”字汇流形，象征多元民族走向团结。", "非洲最大汽车制造基地，也诞生过经典跑车 Perana 与越野改装传奇。"),
    "AR": ("阿根廷", "Argentina", "americas", "布宜诺斯艾利斯", "浅蓝、白、浅蓝三色横条配微笑的“五月太阳”。", "拥有热情的赛车文化（F1 传奇方吉奥故乡），曾制造 Siam Di Tella 与 IKA 车型。"),
    "IL": ("以色列", "Israel", "asia", "耶路撒冷", "白底上下两条蓝纹，正中是蓝色大卫六芒星。", "上世纪曾制造玻璃纤维国民车 Autocars Susita，如今专注自动驾驶技术。"),
    "PT": ("葡萄牙", "Portugal", "europe", "里斯本", "绿红竖分旗面配航海浑天仪与五盾国徽。", "曾制造硬派越野品牌 UMM（União Metalo-Mecânica）与轻型城市车。"),
    "NO": ("挪威", "Norway", "europe", "奥斯陆", "红底镶白边的深蓝北欧十字。", "全球电动车普及率最高的国家，曾研制著名小型城市电车 Think City 与 Buddy。"),
    "HU": ("匈牙利", "Hungary", "europe", "布达佩斯", "红、白、绿三色横条象征力量、忠诚与希望。", "曾诞生世界著名伊卡路斯（Ikarus）客车以及百年早期的马格汽车（MÁG）。"),
    "BG": ("保加利亚", "Bulgaria", "europe", "索菲亚", "白、绿、红三色横条，代表和平、自然与勇敢。", "曾生产 Bulgaralpine 跑车与 Balkan 车型，近年有极简超跑 Sin Cars。"),
    "NZ": ("新西兰", "New Zealand", "other", "惠灵顿", "深蓝底左上角米字旗，右侧四颗红心镶白边的南十字星。", "手工跑车 Hulme 与轻量化越野/代步车 Trekka 诞生地。"),
    "TH": ("泰国", "Thailand", "asia", "曼谷", "红白蓝白红对称五横条（中间深蓝最宽）。", "东南亚底特律，拥有本土轻型车及改装厂商如 Thai Rung。"),
    "ID": ("印度尼西亚", "Indonesia", "asia", "雅加达", "上红下白两色横条，简洁明快。", "近年发展本土品牌 Esemka 与城市电动微车。"),
    "EG": ("埃及", "Egypt", "other", "开罗", "红、白、黑横条中央为金色萨拉丁雄鹰。", "曾以 Nasr 品牌在北非生产国民轿车。"),
    "CL": ("智利", "Chile", "americas", "圣地亚哥", "上白下红，左上角蓝块中有一颗白色五角星。", "曾组装与研发南美特色轻型多用途车 Yagan。"),
    "IE": ("爱尔兰", "Ireland", "europe", "都柏林", "绿、白、橙三色竖条象征不同文化之间的和平共处。", "著名科幻不锈钢鸥翼门跑车德罗宁（DeLorean DMC-12）曾在此工厂生产。"),
    "MC": ("摩纳哥", "Monaco", "europe", "摩纳哥", "上红下白两色横条，简洁典雅。", "F1 传奇蒙特卡洛赛道所在地，诞生过电动车品牌 Venturi。"),
    "TW": ("中国台湾", "Taiwan", "asia", "台北", "", ""),
}

NON_PHOTO_KEYWORDS = (
    "logo", "emblem", "badge", "wordmark", "flag", "map", "diagram",
    "locator", "icon", "symbol", "coat_of_arms", "seal", "signature",
    "headquarters", "factory", "plant", "building", "showroom", "dealership",
    "billboard", "poster", "ad_", "advert", "brochure", "blueprint", "patent",
    "drawing", "sketch", "stamp", "coin", "trophy", "grave", "portrait",
    "person", "founder", "ceo", "interior", "dashboard", "steering", "engine",
    "wheel_hub", "key_fob", "license_plate"
)


def http_get_json(url, cache_key=None, retries=3, timeout=14):
    if cache_key:
        cfile = CACHE_DIR / f"{cache_key}.json"
        if cfile.exists():
            return json.loads(cfile.read_text("utf-8"))

    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if cache_key:
                (CACHE_DIR / f"{cache_key}.json").write_text(
                    json.dumps(data, ensure_ascii=False), "utf-8"
                )
            return data
        except Exception as e:
            last_err = e
            wait = 1.5 * (attempt + 1)
            print(f"  [retry {attempt+1}/{retries}] {url[:70]}... -> {e}, sleep {wait}s", flush=True)
            time.sleep(wait)
    raise RuntimeError(f"Failed fetching {url[:100]}: {last_err}")


def sparql_query(query_str, cache_key):
    url = "https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(query_str)
    return http_get_json(url, cache_key=cache_key, retries=3, timeout=35)


def clean_filename_from_uri(uri):
    if not uri:
        return None
    raw = uri.split("/")[-1]
    return urllib.parse.unquote(raw).replace(" ", "_")


def is_real_car_photo_filename(fname):
    if not fname:
        return False
    low = fname.lower()
    if not (low.endswith(".jpg") or low.endswith(".jpeg") or low.endswith(".webp")):
        return False
    return not any(k in low for k in NON_PHOTO_KEYWORDS)


def resolve_commons_thumbs(filenames, width=500, cache_prefix="commons"):
    """Batch-resolve exact Commons thumburl via MediaWiki imageinfo API (never guesses thumb URLs)."""
    unique_names = sorted({f for f in filenames if f})
    resolved = {}
    batch_size = 45
    for i in range(0, len(unique_names), batch_size):
        batch = unique_names[i : i + batch_size]
        titles = "|".join("File:" + fn for fn in batch)
        url = (
            "https://commons.wikimedia.org/w/api.php?action=query"
            f"&titles={urllib.parse.quote(titles)}"
            f"&prop=imageinfo&iiprop=url&iiurlwidth={width}&format=json"
        )
        ck = f"{cache_prefix}_{width}_{i // batch_size}"
        try:
            res = http_get_json(url, cache_key=ck)
            pages = res.get("query", {}).get("pages", {})
            # Handle title normalizations
            norm_map = {}
            for n in res.get("query", {}).get("normalized", []):
                norm_map[n["to"]] = n["from"]
            for p in pages.values():
                title = p.get("title", "")
                ii = (p.get("imageinfo") or [{}])[0]
                turl = ii.get("thumburl") or ii.get("url")
                orig = ii.get("url")
                if not turl:
                    continue
                clean_title = title.replace("File:", "", 1).replace(" ", "_")
                resolved[clean_title] = {"thumb": turl, "orig": orig or turl}
                if title in norm_map:
                    orig_title = norm_map[title].replace("File:", "", 1).replace(" ", "_")
                    resolved[orig_title] = {"thumb": turl, "orig": orig or turl}
        except Exception as e:
            print(f"  [warn] commons batch {i} failed: {e}")
    return resolved


def search_wikidata_qid(name):
    cpath = CACHE_DIR / "qid_search.json"
    cache = json.loads(cpath.read_text("utf-8")) if cpath.exists() else {}
    if name in cache:
        return cache[name]
    for query in [f"{name} automobile", f"{name} car", name]:
        url = (
            "https://www.wikidata.org/w/api.php?action=wbsearchentities"
            f"&search={urllib.parse.quote(query)}&language=en&limit=3&format=json"
        )
        try:
            res = http_get_json(url)
            for item in res.get("search", []):
                desc = (item.get("description") or "").lower()
                if any(w in desc for w in ("automobil", "car ", "vehicle", "marque", "manufacturer", "truck", "motor")):
                    cache[name] = item["id"]
                    cpath.write_text(json.dumps(cache, ensure_ascii=False), "utf-8")
                    return item["id"]
        except Exception:
            pass
    cache[name] = None
    cpath.write_text(json.dumps(cache, ensure_ascii=False), "utf-8")
    return None


def fetch_wikidata_brand_metadata(qids):
    meta = {}
    qlist = sorted({q for q in qids if q and re.match(r"^Q\d+$", q)})
    batch_size = 55
    for i in range(0, len(qlist), batch_size):
        batch = qlist[i : i + batch_size]
        values = " ".join(f"wd:{q}" for q in batch)
        q = f"""
        SELECT ?item ?labelZh ?labelZhHant ?labelEn ?descZh ?descEn ?countryIso
               (YEAR(?inc) AS ?founded) (YEAR(?dis) AS ?dissolved)
               ?logo ?img ?sitelinks ?enTitle ?isDefunct WHERE {{
          VALUES ?item {{ {values} }}
          OPTIONAL {{ ?item rdfs:label ?labelZh . FILTER(LANG(?labelZh) IN ("zh-cn","zh-hans","zh")) }}
          OPTIONAL {{ ?item rdfs:label ?labelZhHant . FILTER(LANG(?labelZhHant) IN ("zh-hant","zh-tw","zh-hk")) }}
          OPTIONAL {{ ?item rdfs:label ?labelEn . FILTER(LANG(?labelEn) = "en") }}
          OPTIONAL {{ ?item schema:description ?descZh . FILTER(LANG(?descZh) IN ("zh-cn","zh-hans","zh")) }}
          OPTIONAL {{ ?item schema:description ?descEn . FILTER(LANG(?descEn) = "en") }}
          OPTIONAL {{ ?item wdt:P17 ?c . ?c wdt:P297 ?countryIso . }}
          OPTIONAL {{ ?item wdt:P495 ?co . ?co wdt:P297 ?countryIso . }}
          OPTIONAL {{ ?item wdt:P571 ?inc . }}
          OPTIONAL {{ ?item wdt:P576 ?dis . }}
          OPTIONAL {{ ?item wdt:P154 ?logo . }}
          OPTIONAL {{ ?item wdt:P18 ?img . }}
          OPTIONAL {{ ?item wikibase:sitelinks ?sitelinks . }}
          OPTIONAL {{
            ?enArticle schema:about ?item ;
                       schema:isPartOf <https://en.wikipedia.org/> ;
                       schema:name ?enTitle .
          }}
          BIND(EXISTS {{ ?item wdt:P31 wd:Q1589009 }} || EXISTS {{ ?item wdt:P31 wd:Q21980538 }} AS ?isDefunct)
        }}
        """
        ck = f"wd_brand_meta_{i // batch_size}"
        res = sparql_query(q, cache_key=ck)
        for r in res.get("results", {}).get("bindings", []):
            qid = r["item"]["value"].split("/")[-1]
            cur = meta.setdefault(qid, {})
            if not cur.get("labelZh") and "labelZh" in r:
                cur["labelZh"] = r["labelZh"]["value"]
            if not cur.get("labelZhHant") and "labelZhHant" in r:
                cur["labelZhHant"] = r["labelZhHant"]["value"]
            if not cur.get("labelEn") and "labelEn" in r:
                cur["labelEn"] = r["labelEn"]["value"]
            if not cur.get("descZh") and "descZh" in r:
                cur["descZh"] = r["descZh"]["value"]
            if not cur.get("descEn") and "descEn" in r:
                cur["descEn"] = r["descEn"]["value"]
            if not cur.get("countryIso") and "countryIso" in r:
                cur["countryIso"] = r["countryIso"]["value"]
            if not cur.get("founded") and "founded" in r:
                try:
                    cur["founded"] = int(r["founded"]["value"])
                except Exception:
                    pass
            if not cur.get("dissolved") and "dissolved" in r:
                try:
                    cur["dissolved"] = int(r["dissolved"]["value"])
                except Exception:
                    pass
            if not cur.get("logo") and "logo" in r:
                cur["logo"] = clean_filename_from_uri(r["logo"]["value"])
            if not cur.get("img") and "img" in r:
                cur["img"] = clean_filename_from_uri(r["img"]["value"])
            if not cur.get("sitelinks") and "sitelinks" in r:
                cur["sitelinks"] = int(r["sitelinks"]["value"])
            if not cur.get("enTitle") and "enTitle" in r:
                cur["enTitle"] = r["enTitle"]["value"]
            if r.get("isDefunct", {}).get("value") == "true":
                cur["isDefunct"] = True
    return meta


def harvest_extra_wikidata_brands():
    """Harvest additional worldwide active + defunct + obscure car brands from Wikidata."""
    q1 = """
    SELECT DISTINCT ?item ?labelZh ?labelEn ?descZh ?descEn ?countryIso
           (YEAR(?inc) AS ?founded) (YEAR(?dis) AS ?dissolved)
           ?logo ?img ?sitelinks ?enTitle WHERE {
      ?item wdt:P31/wdt:P279* wd:Q786820 .
      ?item wdt:P17 ?c . ?c wdt:P297 ?countryIso .
      ?item wikibase:sitelinks ?sitelinks .
      FILTER(?sitelinks >= 3)
      OPTIONAL { ?item wdt:P154 ?logo . }
      OPTIONAL { ?item wdt:P18 ?img . }
      FILTER(BOUND(?logo) || BOUND(?img) || ?sitelinks >= 8)
      OPTIONAL { ?item rdfs:label ?labelZh . FILTER(LANG(?labelZh) IN ("zh-cn","zh-hans","zh")) }
      OPTIONAL { ?item rdfs:label ?labelEn . FILTER(LANG(?labelEn) = "en") }
      OPTIONAL { ?item schema:description ?descZh . FILTER(LANG(?descZh) IN ("zh-cn","zh-hans","zh")) }
      OPTIONAL { ?item schema:description ?descEn . FILTER(LANG(?descEn) = "en") }
      OPTIONAL { ?item wdt:P571 ?inc . }
      OPTIONAL { ?item wdt:P576 ?dis . }
      OPTIONAL {
        ?enArticle schema:about ?item ;
                   schema:isPartOf <https://en.wikipedia.org/> ;
                   schema:name ?enTitle .
      }
    }
    ORDER BY DESC(?sitelinks)
    LIMIT 900
    """
    res = sparql_query(q1, cache_key="wd_extra_manufacturers_v2")
    by_qid = {}
    for r in res.get("results", {}).get("bindings", []):
        qid = r["item"]["value"].split("/")[-1]
        cur = by_qid.setdefault(qid, {"qid": qid})
        for k in ("labelZh", "labelEn", "descZh", "descEn", "countryIso", "enTitle"):
            if not cur.get(k) and k in r:
                cur[k] = r[k]["value"]
        for ik in ("founded", "dissolved", "sitelinks"):
            if not cur.get(ik) and ik in r:
                try:
                    cur[ik] = int(r[ik]["value"])
                except Exception:
                    pass
        if not cur.get("logo") and "logo" in r:
            cur["logo"] = clean_filename_from_uri(r["logo"]["value"])
        if not cur.get("img") and "img" in r:
            cur["img"] = clean_filename_from_uri(r["img"]["value"])
    return list(by_qid.values())


def harvest_models_for_brands(qids):
    """Fetch real automobile models + Commons photos for every brand QID."""
    models_by_brand = {}
    qlist = sorted({q for q in qids if q and re.match(r"^Q\d+$", q)})
    batch_size = 35
    total_batches = (len(qlist) + batch_size - 1) // batch_size
    for i in range(0, len(qlist), batch_size):
        bnum = i // batch_size + 1
        print(f"   Models SPARQL batch {bnum}/{total_batches}...", flush=True)
        batch = qlist[i : i + batch_size]
        values = " ".join(f"wd:{q}" for q in batch)
        q = f"""
        SELECT ?brand ?model ?labelZh ?labelEn (YEAR(?inc) AS ?year) ?img ?sitelinks WHERE {{
          VALUES ?brand {{ {values} }}
          ?model wdt:P176 ?brand ;
                 wdt:P18 ?img .
          ?model wdt:P31/wdt:P279* wd:Q3231690 .
          OPTIONAL {{ ?model wdt:P571 ?inc . }}
          OPTIONAL {{ ?model wikibase:sitelinks ?sitelinks . }}
          OPTIONAL {{ ?model rdfs:label ?labelZh . FILTER(LANG(?labelZh) IN ("zh-cn","zh-hans","zh")) }}
          OPTIONAL {{ ?model rdfs:label ?labelEn . FILTER(LANG(?labelEn) = "en") }}
        }}
        """
        ck = f"wd_models_{i // batch_size}"
        try:
            res = sparql_query(q, cache_key=ck)
        except Exception as e:
            print(f"  [warn] model batch {i} failed: {e}")
            continue
        for r in res.get("results", {}).get("bindings", []):
            bqid = r["brand"]["value"].split("/")[-1]
            mqid = r["model"]["value"].split("/")[-1]
            fname = clean_filename_from_uri(r["img"]["value"])
            if not is_real_car_photo_filename(fname):
                continue
            b_models = models_by_brand.setdefault(bqid, {})
            cur = b_models.setdefault(mqid, {"qid": mqid, "file": fname})
            if not cur.get("nameZh") and "labelZh" in r:
                cur["nameZh"] = r["labelZh"]["value"]
            if not cur.get("nameEn") and "labelEn" in r:
                cur["nameEn"] = r["labelEn"]["value"]
            if not cur.get("year") and "year" in r:
                try:
                    cur["year"] = int(r["year"]["value"])
                except Exception:
                    pass
            if not cur.get("sitelinks") and "sitelinks" in r:
                cur["sitelinks"] = int(r["sitelinks"]["value"])
    return models_by_brand


def normalize_country(iso, slug):
    era_note = None
    if slug in BRAND_COUNTRY_OVERRIDE:
        iso = BRAND_COUNTRY_OVERRIDE[slug]
    if not iso:
        return None, None
    iso = iso.upper()
    if iso in COUNTRY_NORMALIZE:
        iso, era_note = COUNTRY_NORMALIZE[iso]
    return iso, era_note


def slugify(name):
    s = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return s or "brand"


FORCE_ACTIVE_SLUGS = {"bugatti", "jaguar", "land-rover"}


def is_defunct_brand(entry, wd, slug=""):
    if slug in FORCE_ACTIVE_SLUGS:
        return False
    if wd.get("dissolved") or wd.get("isDefunct"):
        return True
    desc = ((wd.get("descEn") or "") + " " + (wd.get("descZh") or "")).lower()
    if any(w in desc for w in ("defunct", "former ", "extinct", "discontinued", "已停产", "已结业", "前汽车", "历史上")):
        return True
    return False


def main():
    print("1. Fetching car-logos-dataset (435 brands)...", flush=True)
    raw_logos = http_get_json(
        "https://raw.githubusercontent.com/filippofilip95/car-logos-dataset/master/logos/data.json",
        cache_key="car_logos_dataset",
    )
    print(f"   Loaded {len(raw_logos)} base logo records.", flush=True)

    print("2. Harvesting global active + defunct brands from Wikidata...", flush=True)
    extra_wd = harvest_extra_wikidata_brands()
    print(f"   Harvested {len(extra_wd)} Wikidata automobile manufacturer candidates.", flush=True)

    # Match any missing wikidataId in raw_logos using harvested Wikidata labels before falling back
    wd_name_to_qid = {}
    for wd in extra_wd:
        for nm in (wd.get("labelEn"), wd.get("enTitle")):
            if nm:
                wd_name_to_qid[re.sub(r"[^a-z0-9]", "", nm.lower())] = wd["qid"]

    for item in raw_logos:
        if not item.get("wikidataId"):
            norm = re.sub(r"[^a-z0-9]", "", item["name"].lower())
            if norm in wd_name_to_qid:
                item["wikidataId"] = wd_name_to_qid[norm]

    all_qids = [x["wikidataId"] for x in raw_logos if x.get("wikidataId")]
    print(f"3. Fetching detailed Wikidata metadata for {len(all_qids)} base QIDs...", flush=True)
    wd_meta = fetch_wikidata_brand_metadata(all_qids)

    # Merge base 435 + extra Wikidata brands (dedup by wikidataId & normalized name)
    merged_brands = []
    seen_qids = set()
    seen_names = set()

    for item in raw_logos:
        slug = item["slug"]
        qid = item.get("wikidataId")
        wd = wd_meta.get(qid, {}) if qid else {}
        iso, era_note = normalize_country(item.get("country") or wd.get("countryIso"), slug)
        if not iso or iso not in COUNTRY_META:
            # Skip non-sovereign edge entries only if truly unmapped
            continue

        name_en = item["name"]
        norm_name = re.sub(r"[^a-z0-9]", "", name_en.lower())
        name_zh = NAME_ZH_OVERRIDE.get(name_en) or wd.get("labelZh") or wd.get("labelZhHant") or name_en

        founded = item.get("founded") or wd.get("founded")
        dissolved = None if slug in FORCE_ACTIVE_SLUGS else wd.get("dissolved")
        defunct = is_defunct_brand(item, wd, slug)

        img_info = item.get("image") or {}
        logo_thumb = img_info.get("thumb") or img_info.get("optimized")
        logo_large = img_info.get("optimized") or img_info.get("original") or logo_thumb

        rec = {
            "id": slug,
            "nameEn": name_en,
            "nameZh": name_zh,
            "countryId": iso,
            "eraNote": era_note,
            "founded": founded,
            "dissolved": dissolved,
            "defunct": defunct,
            "wikidataId": qid,
            "enTitle": wd.get("enTitle") or name_en,
            "descZh": wd.get("descZh") or "",
            "descEn": wd.get("descEn") or "",
            "logoThumb": logo_thumb,
            "logoLarge": logo_large,
            "commonsLogoFile": wd.get("logo"),
            "brandPhotoFile": wd.get("img") if is_real_car_photo_filename(wd.get("img")) else None,
            "sitelinks": wd.get("sitelinks") or 10,
            "source": "base",
        }
        merged_brands.append(rec)
        if qid:
            seen_qids.add(qid)
        seen_names.add(norm_name)

    # Add extra Wikidata brands (especially defunct / niche / worldwide countries)
    for wd in extra_wd:
        qid = wd["qid"]
        name_en = wd.get("labelEn") or wd.get("enTitle") or wd.get("labelZh")
        if not name_en:
            continue
        norm_name = re.sub(r"[^a-z0-9]", "", name_en.lower())
        if qid in seen_qids or norm_name in seen_names:
            continue

        # Filter out obvious holding groups / non-marques without vehicle photo/logo unless iconic
        desc_low = ((wd.get("descEn") or "") + " " + (wd.get("descZh") or "")).lower()
        if any(skip in desc_low for skip in ("railway", "locomotive", "bicycle", "motorcycle only", "tyre", "tire", "aircraft", "shipyard")):
            continue

        slug = slugify(name_en)
        # Ensure unique id
        existing_ids = {b["id"] for b in merged_brands}
        if slug in existing_ids:
            slug = f"{slug}-{qid.lower()}"

        iso, era_note = normalize_country(wd.get("countryIso"), slug)
        if not iso or iso not in COUNTRY_META:
            continue

        name_zh = NAME_ZH_OVERRIDE.get(name_en) or wd.get("labelZh") or name_en
        defunct = is_defunct_brand({}, wd)
        logo_file = wd.get("logo")
        photo_file = wd.get("img") if is_real_car_photo_filename(wd.get("img")) else None

        # Keep extra brand if it has a real Wikimedia logo OR a real vehicle photo + notable sitelinks
        if not logo_file and not (photo_file and (wd.get("sitelinks") or 0) >= 6):
            continue

        rec = {
            "id": slug,
            "nameEn": name_en,
            "nameZh": name_zh,
            "countryId": iso,
            "eraNote": era_note,
            "founded": wd.get("founded"),
            "dissolved": wd.get("dissolved"),
            "defunct": defunct,
            "wikidataId": qid,
            "enTitle": wd.get("enTitle") or name_en,
            "descZh": wd.get("descZh") or "",
            "descEn": wd.get("descEn") or "",
            "logoThumb": None,
            "logoLarge": None,
            "commonsLogoFile": logo_file,
            "brandPhotoFile": photo_file,
            "sitelinks": wd.get("sitelinks") or 5,
            "source": "wikidata",
        }
        merged_brands.append(rec)
        seen_qids.add(qid)
        seen_names.add(norm_name)

    print(f"5. Total merged worldwide brands: {len(merged_brands)}")

    # Harvest real car models + real photos from Wikidata
    brand_qids = [b["wikidataId"] for b in merged_brands if b.get("wikidataId")]
    print(f"6. Harvesting car models & photos for {len(brand_qids)} brands...")
    models_by_brand = harvest_models_for_brands(brand_qids)

    # Select balanced classic + modern models per brand and collect Commons filenames
    commons_logo_files = []
    commons_photo_files = []
    brand_selected_models = {}

    for b in merged_brands:
        if b.get("commonsLogoFile") and not b.get("logoThumb"):
            commons_logo_files.append(b["commonsLogoFile"])

        raw_models = list((models_by_brand.get(b["wikidataId"]) or {}).values())
        # Prefer models whose English name mentions the brand or shorter clean names
        brand_token = b["nameEn"].split()[0].lower()
        for m in raw_models:
            m_en = (m.get("nameEn") or "").lower()
            brand_match = 1 if brand_token in m_en else 0
            m["_score"] = brand_match * 100 + (m.get("sitelinks") or 0)

        raw_models.sort(key=lambda x: x["_score"], reverse=True)

        classic = [m for m in raw_models if m.get("year") and m["year"] < 2005][:5]
        modern = [m for m in raw_models if not m.get("year") or m["year"] >= 2005][:5]
        chosen = []
        seen_m = set()
        for m in classic + modern:
            if m["qid"] not in seen_m:
                seen_m.add(m["qid"])
                chosen.append(m)
        if len(chosen) < 6:
            for m in raw_models:
                if m["qid"] not in seen_m:
                    seen_m.add(m["qid"])
                    chosen.append(m)
                if len(chosen) >= 8:
                    break

        # Fallback: if no model rows, use the brand's own P18 real car photo
        if not chosen and b.get("brandPhotoFile"):
            chosen.append({
                "qid": b["wikidataId"],
                "nameZh": f"{b['nameZh']} 代表车型",
                "nameEn": b["nameEn"],
                "year": b.get("founded"),
                "file": b["brandPhotoFile"],
                "sitelinks": b.get("sitelinks") or 1,
            })

        brand_selected_models[b["id"]] = chosen
        for m in chosen:
            commons_photo_files.append(m["file"])

    print(f"7. Resolving Commons thumbnails: {len(commons_logo_files)} logos, {len(commons_photo_files)} car photos...")
    resolved_logos = resolve_commons_thumbs(commons_logo_files, width=500, cache_prefix="cm_logo_500")
    resolved_photos = resolve_commons_thumbs(commons_photo_files, width=500, cache_prefix="cm_photo_500")

    final_brands = []
    total_models = 0
    for b in merged_brands:
        logo_thumb = b.get("logoThumb")
        logo_large = b.get("logoLarge")
        if not logo_thumb and b.get("commonsLogoFile"):
            info = resolved_logos.get(b["commonsLogoFile"])
            if info:
                logo_thumb = info["thumb"]
                logo_large = info["orig"]

        models_out = []
        for m in brand_selected_models.get(b["id"], []):
            pinfo = resolved_photos.get(m["file"])
            if not pinfo:
                continue
            yr = m.get("year")
            era = "classic" if (yr and yr < 2005) else "modern"
            if b["defunct"] and not yr:
                era = "classic"
            models_out.append({
                "nameZh": m.get("nameZh") or m.get("nameEn") or b["nameZh"],
                "nameEn": m.get("nameEn") or b["nameEn"],
                "year": yr,
                "era": era,
                "photoThumb": pinfo["thumb"],
                "photoFull": pinfo["orig"],
            })
        total_models += len(models_out)

        # Build concise Chinese summary
        desc_parts = []
        if b["defunct"]:
            if b["founded"] and b["dissolved"]:
                desc_parts.append(f"创立于 {b['founded']} 年，已于 {b['dissolved']} 年停产的历史汽车品牌。")
            elif b["founded"]:
                desc_parts.append(f"创立于 {b['founded']} 年，现已停产或并入历史的品牌。")
            else:
                desc_parts.append("现已停产的历史汽车品牌。")
        else:
            if b["founded"]:
                desc_parts.append(f"创立于 {b['founded']} 年的在产汽车品牌。")
            else:
                desc_parts.append("在产汽车品牌。")
        if b["eraNote"]:
            desc_parts.append(f"（历史归属：{b['eraNote']}）")
        if b["descZh"]:
            desc_parts.append(b["descZh"])
        elif b["descEn"]:
            desc_parts.append(b["descEn"])

        final_brands.append({
            "id": b["id"],
            "nameEn": b["nameEn"],
            "nameZh": b["nameZh"],
            "countryId": b["countryId"],
            "eraNote": b["eraNote"],
            "founded": b["founded"],
            "dissolved": b["dissolved"],
            "defunct": b["defunct"],
            "sitelinks": b["sitelinks"],
            "enTitle": b["enTitle"],
            "summary": " ".join(desc_parts).strip(),
            "logoThumb": logo_thumb,
            "logoLarge": logo_large or logo_thumb,
            "models": models_out,
        })

    # Sort brands within dataset by sitelinks desc
    final_brands.sort(key=lambda x: (x["sitelinks"] or 0, x["nameEn"]), reverse=True)

    # Build active COUNTRIES list from actual brands present
    counts = {}
    defunct_counts = {}
    for b in final_brands:
        cid = b["countryId"]
        counts[cid] = counts.get(cid, 0) + 1
        if b["defunct"]:
            defunct_counts[cid] = defunct_counts.get(cid, 0) + 1

    countries_out = []
    for cid, total in sorted(counts.items(), key=lambda kv: kv[1], reverse=True):
        if cid not in COUNTRY_META:
            continue
        zh, en, cont, cap, flag_fact, culture = COUNTRY_META[cid]
        countries_out.append({
            "id": cid,
            "nameZh": zh,
            "nameEn": en,
            "continent": cont,
            "capital": cap,
            "flagUrl": f"https://flagcdn.com/{cid.lower()}.svg",
            "flagFact": flag_fact,
            "carCulture": culture,
            "brandCount": total,
            "defunctCount": defunct_counts.get(cid, 0),
        })

    print(f"8. Writing {OUT_JS}:")
    print(f"   Countries: {len(countries_out)}")
    print(f"   Brands:    {len(final_brands)} (Defunct/Historic: {sum(1 for b in final_brands if b['defunct'])})")
    print(f"   Models w/ real photos: {total_models}")

    js_payload = (
        "(function (global) {\n"
        "  'use strict';\n"
        "  const CarAtlas = (global.CarAtlas = global.CarAtlas || {});\n"
        f"  CarAtlas.COUNTRIES = {json.dumps(countries_out, ensure_ascii=False)};\n"
        f"  CarAtlas.BRANDS = {json.dumps(final_brands, ensure_ascii=False)};\n"
        "})(window);\n"
    )
    OUT_JS.write_text(js_payload, "utf-8")
    print("Done!")


if __name__ == "__main__":
    main()
