export type Product = {
  id: string;
  name: string;
  urdu: string;
  unit: string;
  pricePaisa: number;
  stock: number;
  /** Other ways customers write it (Roman Urdu, Urdu, short forms). */
  aliases: string[];
};

export const SEED_PRODUCTS: Product[] = [
  { id: "atta-10", name: "Atta 10kg", urdu: "آٹا 10 کلو", unit: "bag", pricePaisa: 145000, stock: 14, aliases: ["atta", "aata", "flour", "آٹا"] },
  { id: "rice-1", name: "Basmati rice 1kg", urdu: "چاول 1 کلو", unit: "kg", pricePaisa: 38000, stock: 40, aliases: ["rice", "chawal", "chaawal", "چاول", "basmati"] },
  { id: "sugar-1", name: "Sugar 1kg", urdu: "چینی 1 کلو", unit: "kg", pricePaisa: 16000, stock: 50, aliases: ["sugar", "cheeni", "chini", "چینی"] },
  { id: "oil-5", name: "Cooking oil 5L", urdu: "کوکنگ آئل 5 لیٹر", unit: "tin", pricePaisa: 265000, stock: 3, aliases: ["oil", "cooking oil", "tail", "tel", "تیل", "آئل"] },
  { id: "ghee-1", name: "Banaspati ghee 1kg", urdu: "گھی 1 کلو", unit: "pack", pricePaisa: 52000, stock: 18, aliases: ["ghee", "ghi", "گھی"] },
  { id: "daal-masoor", name: "Daal masoor 1kg", urdu: "دال مسور 1 کلو", unit: "kg", pricePaisa: 34000, stock: 22, aliases: ["masoor", "daal masoor", "dal masoor", "مسور"] },
  { id: "daal-chana", name: "Daal chana 1kg", urdu: "دال چنا 1 کلو", unit: "kg", pricePaisa: 30000, stock: 20, aliases: ["chana", "daal chana", "dal chana", "چنا"] },
  { id: "tea-450", name: "Tea 450g", urdu: "چائے پتی 450 گرام", unit: "pack", pricePaisa: 95000, stock: 12, aliases: ["tea", "chai", "chaye", "patti", "pati", "چائے", "پتی"] },
  { id: "milk-1", name: "Packet milk 1L", urdu: "دودھ 1 لیٹر", unit: "pack", pricePaisa: 28000, stock: 30, aliases: ["milk", "doodh", "dudh", "دودھ"] },
  { id: "eggs-12", name: "Eggs (dozen)", urdu: "انڈے درجن", unit: "dozen", pricePaisa: 36000, stock: 15, aliases: ["eggs", "egg", "anday", "anda", "andey", "انڈے", "انڈا"] },
  { id: "salt-800", name: "Salt 800g", urdu: "نمک", unit: "pack", pricePaisa: 6000, stock: 35, aliases: ["salt", "namak", "نمک"] },
  { id: "chilli-200", name: "Red chilli 200g", urdu: "لال مرچ 200 گرام", unit: "pack", pricePaisa: 22000, stock: 4, aliases: ["mirch", "lal mirch", "chilli", "مرچ"] },
  { id: "soap", name: "Bath soap", urdu: "صابن", unit: "piece", pricePaisa: 12000, stock: 48, aliases: ["soap", "sabun", "saban", "صابن"] },
  { id: "surf-1", name: "Washing powder 1kg", urdu: "سرف 1 کلو", unit: "pack", pricePaisa: 48000, stock: 10, aliases: ["surf", "washing powder", "سرف"] },
  { id: "bread", name: "Bread", urdu: "ڈبل روٹی", unit: "piece", pricePaisa: 18000, stock: 0, aliases: ["bread", "double roti", "ڈبل روٹی"] },
];
