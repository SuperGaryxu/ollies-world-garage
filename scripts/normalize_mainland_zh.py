#!/usr/bin/env python3
"""Normalize all Chinese text in js/atlas-data.js to Mainland China Simplified Chinese terminology."""

from __future__ import annotations

import ctypes
import json
import re
from pathlib import Path

ATLAS_DATA_PATH = Path("/Users/edy/.gemini/antigravity/scratch/world-car-atlas/js/atlas-data.js")

# Pass 1: Exact brand-ID Mainland Chinese names (overrides Wikidata/TW/HK labels)
BRAND_NAME_OVERRIDES: dict[str, str] = {
    "subaru": "斯巴鲁",
    "subaru-corporation": "斯巴鲁集团",
    "lexus": "雷克萨斯",
    "mercedes-benz": "梅赛德斯-奔驰",
    "mercedes-amg": "梅赛德斯-AMG",
    "mercedes-maybach": "梅赛德斯-迈巴赫",
    "maybach": "迈巴赫",
    "volkswagen": "大众",
    "volkswagen-commercial-vehicles": "大众商用车",
    "volkswagen-do-brasil": "巴西大众",
    "saab": "萨博",
    "yamaha-motor-company": "雅马哈发动机",
    "mazda": "马自达",
    "alfa-romeo": "阿尔法·罗密欧",
    "lamborghini": "兰博基尼",
    "fiat": "菲亚特",
    "fiat-professional": "菲亚特商用车",
    "land-rover": "路虎",
    "peugeot": "标致",
    "groupe-psa": "标致雪铁龙集团",
    "stellantis": "斯特兰蒂斯",
    "mclaren": "迈凯伦",
    "aston-martin": "阿斯顿·马丁",
    "koenigsegg": "柯尼塞格",
    "bugatti": "布加迪",
    "pontiac": "庞蒂亚克",
    "oldsmobile": "奥兹莫比尔",
    "chrysler": "克莱斯勒",
    "cadillac": "凯迪拉克",
    "cadillac-formula-1-team": "凯迪拉克车队",
    "infiniti": "英菲尼迪",
    "acura": "讴歌",
    "seat": "西雅特",
    "skoda": "斯柯达",
    "mini": "MINI",
    "lotus-cars": "路特斯",
    "lotus": "路特斯",
    "volvo": "沃尔沃",
    "volvo-cars": "沃尔沃汽车",
    "volvo-buses": "沃尔沃客车",
    "volvo-trucks": "沃尔沃卡车",
    "man-se": "曼恩集团",
    "harley-davidson": "哈雷戴维森",
    "nsu-motorenwerke": "NSU汽车",
    "ikarus": "伊凯洛斯巴士",
    "maruti-suzuki": "马鲁蒂铃木",
    "mack": "马克卡车",
    "belaz": "别拉斯",
    "cooper-car-company": "库珀汽车",
    "maz": "明斯克汽车厂",
    "bmw-m": "宝马M",
    "spyker-cars": "世爵",
    "rimac-automobili": "锐马克",
    "dmc": "德罗宁汽车",
    "british-leyland": "英国利兰",
    "yutong": "宇通客车",
    "kwang-yang-motor": "光阳摩托",
    "hero-motocorp": "英雄摩托",
    "british-motor-corporation": "英国汽车公司",
    "tata-daewoo": "塔塔大宇商用车",
    "caterham-cars": "卡特汉姆",
    "freightliner": "福莱纳",
    "z-ndapp": "尊达普",
    "triumph-motorcycles-ltd": "凯旋摩托",
    "leyland": "利兰汽车",
    "indian-motorcycle": "印第安摩托",
    "bedford-vehicles": "贝德福德汽车",
    "automobiles-gonfaronnaises-sportives": "AGS车队",
    "steyr-daimler-puch": "斯太尔-戴姆勒-普赫",
    "ma-m-yat-umm-al-ray-n": "麦格纳斯太尔",
    "cagiva": "卡吉瓦",
    "ac": "AC汽车",
    "wolseley-motor-company": "沃尔斯利汽车",
    "ansaldo": "安萨尔多",
    "rootes-group": "鲁特斯集团",
    "otokar": "奥托卡尔",
    "nanjing-automobile": "南京汽车集团",
    "marcopolo": "马可波罗客车",
    "geo": "吉优",
    "geely-auto": "吉利汽车",
    "abt-sportsline": "ABT车队",
    "vignale": "维尼亚莱",
    "carroll-shelby-international": "谢尔比",
    "austro-daimler": "奥地利-戴姆勒",
    "alenia-aermacchi": "阿莱尼亚·马基",
    "stanley-motor-carriage-company": "斯坦利蒸汽汽车",
    "pierce-arrow": "皮尔斯-阿罗",
    "daimler-truck": "戴姆勒卡车",
    "kawasaki-motors": "川崎摩托",
    "kaiser": "凯撒汽车",
    "ginetta": "吉内塔",
    "standard-motor-company": "标准汽车",
    "siemens-schuckert": "西门子-舒克特",
    "santana-motor": "桑塔纳汽车",
    "liaz": "利基诺客车",
    "alexander-dennis": "亚历山大·丹尼斯",
    "lister": "利斯特",
    "carlsson": "卡尔森",
    "zhongtong": "中通客车",
    "hawtai": "华泰汽车",
    "elva": "艾尔瓦",
}

# Pass 2: Unambiguous Taiwan/HK -> Mainland automotive phrase mapping (longest-match first)
PHRASE_MAP: dict[str, str] = {
    "梅賽德斯-賓士": "梅赛德斯-奔驰",
    "梅赛德斯-宾士": "梅赛德斯-奔驰",
    "梅賽德斯—賓士": "梅赛德斯-奔驰",
    "梅赛德斯—宾士": "梅赛德斯-奔驰",
    "梅賽德斯-奔馳": "梅赛德斯-奔驰",
    "梅賽德斯-平治": "梅赛德斯-奔驰",
    "梅赛德斯-平治": "梅赛德斯-奔驰",
    "奧斯頓·馬丁": "阿斯顿·马丁",
    "奧斯頓馬丁": "阿斯顿·马丁",
    "奥斯顿·马丁": "阿斯顿·马丁",
    "奥斯顿马丁": "阿斯顿·马丁",
    "雅士頓馬田": "阿斯顿·马丁",
    "雅士顿马田": "阿斯顿·马丁",
    "阿斯頓·馬丁": "阿斯顿·马丁",
    "阿斯頓馬丁": "阿斯顿·马丁",
    "愛快·羅密歐": "阿尔法·罗密欧",
    "愛快羅密歐": "阿尔法·罗密欧",
    "爱快·罗密欧": "阿尔法·罗密欧",
    "爱快罗密欧": "阿尔法·罗密欧",
    "愛快罗密欧": "阿尔法·罗密欧",
    "阿爾法·羅密歐": "阿尔法·罗密欧",
    "阿爾法羅密歐": "阿尔法·罗密欧",
    "阿尔法罗密欧": "阿尔法·罗密欧",
    "愛快": "阿尔法·罗密欧",
    "速霸陸": "斯巴鲁",
    "速霸陆": "斯巴鲁",
    "藍寶堅尼": "兰博基尼",
    "蓝宝坚尼": "兰博基尼",
    "林寶堅尼": "兰博基尼",
    "林宝坚尼": "兰博基尼",
    "荒原路華": "路虎",
    "荒原路华": "路虎",
    "越野路華": "路虎",
    "越野路华": "路虎",
    "科尼賽克": "柯尼塞格",
    "科尼赛克": "柯尼塞格",
    "柯尼賽格": "柯尼塞格",
    "龐帝亞克": "庞蒂亚克",
    "庞帝亚克": "庞蒂亚克",
    "龐蒂亞克": "庞蒂亚克",
    "龐帝克": "庞蒂亚克",
    "庞帝克": "庞蒂亚克",
    "奧斯摩比": "奥兹莫比尔",
    "奥斯摩比": "奥兹莫比尔",
    "奧茲莫比爾": "奥兹莫比尔",
    "奥兹摩比": "奥兹莫比尔",
    "麥拉倫": "迈凯伦",
    "麦拉伦": "迈凯伦",
    "麥拿倫": "迈凯伦",
    "麦拿伦": "迈凯伦",
    "麥拿侖": "迈凯伦",
    "麦拿仑": "迈凯伦",
    "麥凱輪": "迈凯伦",
    "迈凯轮": "迈凯伦",
    "西亞特": "西雅特",
    "西亚特": "西雅特",
    "賓士": "奔驰",
    "宾士": "奔驰",
    "平治": "奔驰",
    "凌志": "雷克萨斯",
    "福斯": "大众",
    "紳寶": "萨博",
    "绅宝": "萨博",
    "山葉": "雅马哈",
    "山叶": "雅马哈",
    "萬事得": "马自达",
    "万事得": "马自达",
    "飛雅特": "菲亚特",
    "飞雅特": "菲亚特",
    "快意汽車": "菲亚特汽车",
    "寶獅": "标致",
    "宝狮": "标致",
    "標緻": "标致",
    "标緻": "标致",
    "標致": "标致",
    "布佳迪": "布加迪",
    "佳士拿": "克莱斯勒",
    "克萊斯勒": "克莱斯勒",
    "佳迪拉克": "凯迪拉克",
    "凱迪拉克": "凯迪拉克",
    "積架": "捷豹",
    "勞斯萊斯": "劳斯莱斯",
    "瑪莎拉蒂": "玛莎拉蒂",
    "保時捷": "保时捷",
    "沃克斯豪爾": "沃克斯豪尔",
    "斯柯達": "斯柯达",
    "達契亞": "达契亚",
    "達西亞": "达西亚",
    "德羅寧": "德罗宁",
    "德罗宁": "德罗宁",
    "馬魯蒂": "马鲁蒂",
    "喜美": "思域",
    "雅哥": "雅阁",
    "冠美麗": "凯美瑞",
    "硬皮鯊": "翼豹",
    "力獅": "力狮",
    "金龜車": "甲壳虫",
    "金龟车": "甲壳虫",
    "甲蟲車": "甲壳虫",
    "甲虫车": "甲壳虫",
    "休旅車": "SUV",
    "休旅车": "SUV",
    "計程車": "出租车",
    "计程车": "出租车",
    "油電車": "混动车",
    "油电车": "混动车",
    "房車賽": "房车赛",
    "貨櫃車": "集装箱卡车",
    "砂石車": "自卸卡车",
    "曳引車": "牵引车",
    "廂型車": "厢式货车",
    "皮卡車": "皮卡",
    "發動機": "发动机",
    "摩托車": "摩托车",
    "商用車": "商用车",
    "運輸車": "运输车",
    "電動車": "电动车",
    "概念車": "概念车",
    "消防車": "消防车",
    "救護車": "救护车",
    "警車": "警车",
    "賽車": "赛车",
    "跑車": "跑车",
    "卡車": "卡车",
    "貨車": "货车",
    "客車": "客车",
    "汽車": "汽车",
    "車廠": "车厂",
    "車隊": "车队",
    "集團": "集团",
}

PHRASE_REGEX = re.compile(
    "|".join(re.escape(k) for k in sorted(PHRASE_MAP.keys(), key=len, reverse=True))
)

# Rare Traditional / TW variant characters fallback after CFStringTransform
CHAR_FALLBACK_MAP = str.maketrans(
    {
        "臺": "台",
        "裡": "里",
        "麵": "面",
        "隻": "只",
        "後": "后",
        "著": "着",
        "麼": "么",
        "為": "为",
        "與": "与",
        "於": "于",
        "蕯": "撒",
    }
)


class TraditionalToSimplifiedConverter:
    """Zero-dependency Traditional->Simplified converter via macOS CoreFoundation."""

    kCFStringEncodingUTF8 = 0x08000100

    def __init__(self) -> None:
        cf = ctypes.cdll.LoadLibrary(
            "/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation"
        )
        cf.CFStringCreateWithCString.restype = ctypes.c_void_p
        cf.CFStringCreateWithCString.argtypes = [
            ctypes.c_void_p,
            ctypes.c_char_p,
            ctypes.c_uint32,
        ]
        cf.CFStringCreateMutableCopy.restype = ctypes.c_void_p
        cf.CFStringCreateMutableCopy.argtypes = [
            ctypes.c_void_p,
            ctypes.c_long,
            ctypes.c_void_p,
        ]
        cf.CFStringTransform.restype = ctypes.c_bool
        cf.CFStringTransform.argtypes = [
            ctypes.c_void_p,
            ctypes.c_void_p,
            ctypes.c_void_p,
            ctypes.c_bool,
        ]
        cf.CFStringGetCString.restype = ctypes.c_bool
        cf.CFStringGetCString.argtypes = [
            ctypes.c_void_p,
            ctypes.c_char_p,
            ctypes.c_long,
            ctypes.c_uint32,
        ]
        cf.CFRelease.argtypes = [ctypes.c_void_p]
        cf.CFRelease.restype = None

        self.cf = cf
        self.transform_id = cf.CFStringCreateWithCString(
            None, b"Traditional-Simplified", self.kCFStringEncodingUTF8
        )

    def convert(self, text: str) -> str:
        if not text:
            return text
        encoded = text.encode("utf-8")
        src = self.cf.CFStringCreateWithCString(None, encoded, self.kCFStringEncodingUTF8)
        if not src:
            return text
        mut = self.cf.CFStringCreateMutableCopy(None, 0, src)
        self.cf.CFRelease(src)
        if not mut:
            return text
        try:
            self.cf.CFStringTransform(mut, None, self.transform_id, False)
            buf_size = max(len(encoded) * 4 + 32, 256)
            buf = ctypes.create_string_buffer(buf_size)
            ok = self.cf.CFStringGetCString(
                mut, buf, buf_size, self.kCFStringEncodingUTF8
            )
            if ok:
                return buf.value.decode("utf-8")
            return text
        finally:
            self.cf.CFRelease(mut)


def apply_brand_context(text: str, brand_id: str, name_en: str) -> str:
    """Apply brand-specific HK/TW -> Mainland terms that depend on context."""
    bid = brand_id.lower()
    en = name_en.lower()

    if "volvo" in bid or "volvo" in en:
        text = text.replace("富豪", "沃尔沃")
    if "lotus" in bid or en == "lotus cars" or en == "lotus":
        text = text.replace("蓮花", "路特斯").replace("莲花", "路特斯")
    if "infiniti" in bid or "infiniti" in en:
        text = text.replace("無限", "英菲尼迪").replace("无限", "英菲尼迪")
    if "acura" in bid or "acura" in en:
        text = text.replace("極品", "讴歌").replace("极品", "讴歌")
    if bid == "seat" or en == "seat":
        text = text.replace("喜悅", "西雅特").replace("喜悦", "西雅特")
    if "land-rover" in bid or "land rover" in en:
        text = text.replace("路華", "路虎").replace("路华", "路虎")
    if "peugeot" in bid or "peugeot" in en:
        text = text.replace("寶獅", "标致").replace("宝狮", "标致")
    if "subaru" in bid or "subaru" in en:
        text = text.replace("速霸陸", "斯巴鲁").replace("速霸陆", "斯巴鲁")
    if bid == "fiat-professional":
        text = re.sub(r"^Fiat Professional\s*", "", text)
    return text


def normalize_text(
    text: str,
    converter: TraditionalToSimplifiedConverter,
    brand_id: str = "",
    name_en: str = "",
) -> str:
    if not text:
        return text
    out = PHRASE_REGEX.sub(lambda m: PHRASE_MAP[m.group(0)], text)
    if brand_id or name_en:
        out = apply_brand_context(out, brand_id, name_en)
    out = converter.convert(out)
    out = out.translate(CHAR_FALLBACK_MAP)
    # Second phrase pass handles cases exposed after character simplification (e.g., 捷克/奥兹莫比尔 etc.)
    out = PHRASE_REGEX.sub(lambda m: PHRASE_MAP[m.group(0)], out)
    # Clean duplicate spaces introduced by replacements
    out = re.sub(r"\s{2,}", " ", out).strip()
    return out


def extract_json_assignment(source: str, var_name: str) -> tuple[object, int, int]:
    marker = f"{var_name} = "
    idx = source.find(marker)
    if idx == -1:
        raise ValueError(f"Could not find assignment for {var_name}")
    json_start = idx + len(marker)
    decoder = json.JSONDecoder()
    obj, end_idx = decoder.raw_decode(source, json_start)
    return obj, json_start, end_idx


def main() -> None:
    source = ATLAS_DATA_PATH.read_text(encoding="utf-8")
    countries, c_start, c_end = extract_json_assignment(source, "CarAtlas.COUNTRIES")
    brands, b_start, b_end = extract_json_assignment(source, "CarAtlas.BRANDS")

    converter = TraditionalToSimplifiedConverter()

    country_changes = 0
    for c in countries:
        for field in ("nameZh", "regionZh"):
            if field in c and isinstance(c[field], str):
                updated = normalize_text(c[field], converter)
                if updated != c[field]:
                    c[field] = updated
                    country_changes += 1

    brand_name_changes = 0
    brand_summary_changes = 0
    model_name_changes = 0

    for b in brands:
        bid = b.get("id", "")
        en = b.get("nameEn", "")

        old_name = b.get("nameZh", "")
        if bid in BRAND_NAME_OVERRIDES:
            new_name = BRAND_NAME_OVERRIDES[bid]
        else:
            new_name = normalize_text(old_name, converter, bid, en)
        if new_name != old_name:
            b["nameZh"] = new_name
            brand_name_changes += 1

        old_summary = b.get("summary", "")
        if isinstance(old_summary, str) and old_summary:
            new_summary = normalize_text(old_summary, converter, bid, en)
            if new_summary != old_summary:
                b["summary"] = new_summary
                brand_summary_changes += 1

        for m in b.get("models", []):
            old_m_zh = m.get("nameZh", "")
            if isinstance(old_m_zh, str) and old_m_zh:
                new_m_zh = normalize_text(old_m_zh, converter, bid, en)
                if new_m_zh != old_m_zh:
                    m["nameZh"] = new_m_zh
                    model_name_changes += 1

    # Rebuild atlas-data.js preserving surrounding wrapper
    c_json = json.dumps(countries, ensure_ascii=False, indent=2)
    b_json = json.dumps(brands, ensure_ascii=False, indent=2)

    if b_start < c_start:
        raise RuntimeError("Unexpected order of COUNTRIES and BRANDS in atlas-data.js")

    updated_source = (
        source[:c_start]
        + c_json
        + source[c_end:b_start]
        + b_json
        + source[b_end:]
    )
    ATLAS_DATA_PATH.write_text(updated_source, encoding="utf-8")

    print(f"Total countries: {len(countries)}, country field changes: {country_changes}")
    print(f"Total brands: {len(brands)}, brand nameZh changes: {brand_name_changes}, summary changes: {brand_summary_changes}")
    print(f"Total models checked: {sum(len(b.get('models', [])) for b in brands)}, model nameZh changes: {model_name_changes}")


if __name__ == "__main__":
    main()
