/** The ten starting dishes of the Restaurant page (no prices). Photos live in assets/dishes/ and are credited in CREDITS.md. */
type L = Record<"ka" | "en" | "ru", string>;

export type DishSeed = {
  slug: string;
  name: L;
  description: L;
  photo?: { file: string; source: string; author: string; license: string; alt: L };
};

export const DISHES: DishSeed[] = [
  {
    slug: "adjarian-khachapuri",
    name: { ka: "აჭარული ხაჭაპური", en: "Adjarian khachapuri", ru: "Аджарский хачапури" },
    description: {
      ka: "ნავის ფორმის პური გამდნარი ყველით, რომელსაც მიწოდების წინ კვერცხის გულსა და კარაქს ამატებენ. აჭარის სამზარეულოს სავიზიტო ბარათი.",
      en: "A boat-shaped bread filled with melted cheese, topped with an egg yolk and butter just before it is served. Adjara's signature dish.",
      ru: "Хлеб в форме лодочки с расплавленным сыром. Перед подачей в него добавляют яичный желток и сливочное масло. Визитная карточка аджарской кухни.",
    },
    photo: {
      file: "adjarian-khachapuri.jpg",
      source: "https://www.pexels.com/photo/khachapuri-on-plate-15913594/",
      author: "Valeria Boltneva",
      license: "Pexels License",
      alt: {
        ka: "აჭარული ხაჭაპური კვერცხის გულითა და კარაქით თეთრ თეფშზე",
        en: "Adjarian khachapuri with an egg yolk and butter on a white plate",
        ru: "Аджарский хачапури с яичным желтком и маслом на белой тарелке",
      },
    },
  },
  {
    slug: "khinkali",
    name: { ka: "ხინკალი", en: "Khinkali", ru: "Хинкали" },
    description: {
      ka: "ცომში გახვეული სუნელებიანი ხორცი, შიგნით ცხელი წვენით. ხინკალს ხელით მიირთმევენ: ჯერ წვენს სვამენ, მერე კი ჭამენ.",
      en: "Spiced meat wrapped in dough, with hot juices sealed inside. Hold it by the knot, sip the juices first, then eat.",
      ru: "Пряное мясо в тесте с горячим бульоном внутри. Хинкали берут за хвостик, сначала выпивают бульон, а потом едят.",
    },
    photo: {
      file: "khinkali.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Pork_Khinkali_at_Georgia%27s_Feast,_Beijing_(20230719120524).jpg",
      author: "N509FZ",
      license: "CC BY-SA 4.0",
      alt: {
        ka: "სამი ხინკალი ოხრახუშით თეთრ თეფშზე",
        en: "Three khinkali with parsley on a white plate",
        ru: "Три хинкали с петрушкой на белой тарелке",
      },
    },
  },
  {
    slug: "mtsvadi",
    name: { ka: "მწვადი", en: "Mtsvadi", ru: "Мцвади" },
    description: {
      ka: "შამფურზე შემწვარი ღორის ან ხბოს ხორცი, ახალი ხახვით.",
      en: "Pork or veal grilled on skewers, served with fresh onion.",
      ru: "Свинина или телятина, зажаренная на шампурах, со свежим луком.",
    },
    photo: {
      file: "mtsvadi.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Lamb_shish_kebab_with_onions_and_spicy_sauce_at_Little_Georgia_restaurant.jpg",
      author: "Ser Amantio di Nicolao",
      license: "CC0",
      alt: {
        ka: "შემწვარი ხორცი დაჭრილი ხახვითა და მწვანილით თუჯის ტაფაზე, წითელი სოუსითა და პურით",
        en: "Grilled meat with sliced onion and herbs on a cast-iron plate, with red sauce and bread",
        ru: "Жареное мясо с нарезанным луком и зеленью на чугунной сковороде, с красным соусом и хлебом",
      },
    },
  },
  {
    slug: "chkmeruli",
    name: { ka: "შქმერული", en: "Chkmeruli", ru: "Шкмерули" },
    description: {
      ka: "შემწვარი წიწილა, კეცზე ნივრიან და ნაღებიან სოუსში ჩაშუშული. ცხლად მიირთმევენ, პურთან ერთად.",
      en: "Fried young chicken simmered in a garlic and cream sauce in a clay dish. Served hot, with bread for the sauce.",
      ru: "Жареный цыплёнок, томлённый в чесночно-сливочном соусе в глиняной сковороде. Подаётся горячим, с хлебом.",
    },
    photo: {
      file: "chkmeruli.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Georgian_cuisine_(33309210248).jpg",
      author: "Gigi Griffis from Full-Time Traveler",
      license: "CC BY 2.0",
      alt: {
        ka: "წიწილა ნივრიან სოუსში მუქ კეცზე",
        en: "Chicken in garlic sauce in a dark clay dish",
        ru: "Цыплёнок в чесночном соусе в тёмной глиняной сковороде",
      },
    },
  },
  {
    slug: "lobio",
    name: { ka: "ლობიო ქოთანში", en: "Lobio in a clay pot", ru: "Лобио в горшочке" },
    description: {
      ka: "წითელი ლობიო, ხახვით, მწვანილითა და სუნელებით მოხარშული და ქოთანში მიწოდებული. ტრადიციულად მჭადთან ერთად მიირთმევენ.",
      en: "Red beans slowly cooked with onion, herbs and spices, served in a clay pot. Traditionally eaten with mchadi cornbread.",
      ru: "Красная фасоль, приготовленная с луком, зеленью и специями и поданная в глиняном горшочке. Традиционно её едят с кукурузной лепёшкой мчади.",
    },
    photo: {
      file: "lobio.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Lobio_with_tomatoes.jpg",
      author: "Georgian Recipes at Georgia About",
      license: "CC BY 3.0",
      alt: {
        ka: "ლობიო მწვანილითა და ხახვით პატარა ქოთანში, პურის გვერდით",
        en: "Lobio with herbs and onion in a small clay pot, next to a loaf of bread",
        ru: "Лобио с зеленью и луком в маленьком глиняном горшочке рядом с хлебом",
      },
    },
  },
  {
    slug: "pkhali",
    name: { ka: "ფხალი", en: "Pkhali", ru: "Пхали" },
    description: {
      ka: "წვრილად დაჭრილი ისპანახი, ჭარხალი ან სხვა ბოსტნეული ნიგვზით, ნივრითა და სუნელებით, ხშირად ბროწეულის მარცვლებით მორთული.",
      en: "Finely chopped spinach, beetroot or other vegetables mixed with ground walnuts, garlic and spices, often topped with pomegranate seeds.",
      ru: "Мелко рубленные шпинат, свёкла или другие овощи с грецкими орехами, чесноком и пряностями, часто украшенные зёрнами граната.",
    },
    photo: {
      file: "pkhali.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Ispanakhis_pkhali.JPG",
      author: "Georgi1",
      license: "CC BY-SA 3.0",
      alt: {
        ka: "ისპანახის ფხალი თეთრ თეფშზე",
        en: "Spinach pkhali on a white plate",
        ru: "Пхали из шпината на белой тарелке",
      },
    },
  },
  {
    slug: "badrijani-nigvzit",
    name: { ka: "ბადრიჯანი ნიგვზით", en: "Aubergine rolls with walnut", ru: "Баклажаны с орехами" },
    description: {
      ka: "შემწვარი ბადრიჯნის თხელი ნაჭრები, ნიგვზისა და ნივრის გულსართით გახვეული და ბროწეულით მორთული.",
      en: "Thin slices of fried aubergine rolled around a walnut and garlic paste, sprinkled with pomegranate seeds.",
      ru: "Тонкие ломтики жареного баклажана, свёрнутые с начинкой из грецких орехов и чеснока, с зёрнами граната.",
    },
    photo: {
      file: "badrijani-nigvzit.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Nigvziani_badrijani_in_Vilnius.jpg",
      author: "Sdkb",
      license: "CC BY-SA 4.0",
      alt: {
        ka: "ბადრიჯანი ნიგვზით, ბროწეულის მარცვლებითა და მწვანილით",
        en: "Aubergine rolls with walnut paste, pomegranate seeds and greens",
        ru: "Рулетики из баклажанов с ореховой пастой, гранатом и зеленью",
      },
    },
  },
  {
    slug: "chakapuli",
    name: { ka: "ჩაქაფული", en: "Chakapuli", ru: "Чакапули" },
    description: {
      ka: "ტარხუნით, მწვანე ტყემლით, თეთრი ღვინითა და მწვანილით ჩაშუშული ბატკნის ან ხბოს ხორცი.",
      en: "Lamb or veal stewed with tarragon, sour green plums, white wine and fresh herbs.",
      ru: "Баранина или телятина, тушённая с эстрагоном, зелёной алычой, белым вином и свежей зеленью.",
    },
    photo: {
      file: "chakapuli.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Chakapuli.jpg",
      author: "Georgian Recipes at Georgia About",
      license: "CC BY 3.0",
      alt: {
        ka: "ჩაქაფული: მწვანე ტყემლითა და მწვანილით ჩაშუშული ხორცი მინის ჯამში",
        en: "Chakapuli: meat stewed with green plums and herbs in a glass bowl",
        ru: "Чакапули: мясо, тушённое с зелёной алычой и зеленью, в стеклянной миске",
      },
    },
  },
  {
    slug: "borano",
    name: { ka: "ბორანო", en: "Borano", ru: "Борано" },
    description: {
      ka: "აჭარული კერძი: ერბოში გამდნარი ყველი, ხშირად ცოტაოდენი სიმინდის ფქვილით. ცხლად მიირთმევენ, მჭადთან ერთად.",
      en: "An Adjarian dish of cheese melted in hot clarified butter, often with a little cornmeal. Eaten hot, with cornbread.",
      ru: "Аджарское блюдо: сыр, расплавленный в топлёном масле, часто с небольшим количеством кукурузной муки. Едят горячим, с кукурузной лепёшкой.",
    },
  },
  {
    slug: "churchkhela",
    name: { ka: "ჩურჩხელა", en: "Churchkhela", ru: "Чурчхела" },
    description: {
      ka: "ძაფზე ასხმული ნიგოზი, რომელსაც რამდენჯერმე ავლებენ შესქელებულ ყურძნის წვენში — თათარაში — და შემდეგ აშრობენ. ტრადიციული ქართული ტკბილეული.",
      en: "Walnuts threaded on a string, dipped several times in thickened grape juice and then dried. A traditional Georgian sweet.",
      ru: "Грецкие орехи, нанизанные на нитку, несколько раз обмакнутые в загущённый виноградный сок и затем высушенные. Традиционная грузинская сладость.",
    },
    photo: {
      file: "churchkhela.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Churchkela_on_a_plate.jpg",
      author: "Victoria Vasilieva",
      license: "CC BY-SA 2.0",
      alt: {
        ka: "სხვადასხვა ფერის ჩურჩხელები",
        en: "Strings of churchkhela in several colours",
        ru: "Разноцветная чурчхела",
      },
    },
  },
];
