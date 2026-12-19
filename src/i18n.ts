export const locales = ["ru", "en"] as const;
export type Locale = (typeof locales)[number];

const messages = {
  "preview.title": { ru: "Симулятор зрения", en: "Vision simulator" },
  "preview.lead": {
    ru: "Выберите нарушение зрения и двигайте разделитель, чтобы сравнить изображения.",
    en: "Choose a vision condition and drag the divider to compare the images.",
  },
  "preview.lab": { ru: "Лаборатория", en: "Optics lab" },
  "preview.reset": { ru: "Сбросить", en: "Reset" },
  "preview.original": { ru: "Оригинал", en: "Original" },
  "preview.compare": { ru: "Доля оригинала", en: "Original image share" },
  "preview.expand": { ru: "На весь экран", en: "Full screen" },
  "preview.close": { ru: "Свернуть", en: "Exit full screen" },
  "preview.scenes": { ru: "Сцена", en: "Scene" },
  "preview.mountains": { ru: "Горы", en: "Mountains" },
  "preview.city": { ru: "Город", en: "City" },
  "preview.book": { ru: "Чтение", en: "Reading" },
  "preview.night": { ru: "Ночь", en: "Night" },
  "preview.upload": { ru: "Своё фото", en: "Your photo" },
  "preview.uploadNote": {
    ru: "При первой оценке глубины своего фото браузер загрузит модель Depth Anything V2 Small и WebAssembly (около 42 МБ до сжатия). Фото остаётся на устройстве.",
    en: "The first time you estimate depth for your own photo, the browser downloads the Depth Anything V2 Small model and WebAssembly (about 42 MB before compression). Your photo stays on your device.",
  },
  "preview.depthMap": { ru: "Карта глубины", en: "Depth map" },
  "preview.depthLegend": { ru: "Светлее — ближе, темнее — дальше", en: "Lighter is closer, darker is farther" },
  "preview.condition": { ru: "Нарушение зрения", en: "Vision condition" },
  "preview.strength": { ru: "Сила эффекта", en: "Effect strength" },
  "preview.myopia": { ru: "Близорукость", en: "Nearsightedness" },
  "preview.hyperopia": { ru: "Дальнозоркость", en: "Farsightedness" },
  "preview.tunnel": { ru: "Туннельное зрение", en: "Tunnel vision" },
  "preview.color": { ru: "Дальтонизм", en: "Color blindness" },
  "hint.myopia": {
    ru: "Далёкие предметы выглядят размытыми, а вблизи детали видны чётче.",
    en: "Distant objects look blurry, while details up close appear clearer.",
  },
  "hint.hyperopia": {
    ru: "Сложнее разглядеть детали вблизи. Попробуйте рассмотреть текст на странице книги.",
    en: "Nearby details can be harder to see. Try reading the text in the book scene.",
  },
  "hint.depthLoading": {
    ru: "Готовим карту глубины…",
    en: "Preparing the depth map…",
  },
  "hint.depthMapFailed": {
    ru: "Не удалось показать карту глубины.",
    en: "The depth map could not be displayed.",
  },
  "hint.depthFailed": {
    ru: "Не удалось определить глубину. Пока размытие одинаково по всему снимку.",
    en: "Could not estimate depth. The photo is blurred uniformly for now.",
  },
  "hint.astigmatism": {
    ru: "Одни линии размываются сильнее других. Это особенно заметно на ночных огнях.",
    en: "Lines in some directions blur more than others. Look at the lights in the night scene.",
  },
  "hint.cataract": {
    ru: "Цвета тускнеют, контуры теряют чёткость. Вокруг ярких огней видны ореолы.",
    en: "Colors fade, edges soften, and halos appear around bright lights.",
  },
  "hint.tunnel": {
    ru: "По краям поля зрения детали исчезают. Видимой остаётся центральная часть сцены.",
    en: "Details at the edges of the visual field disappear. The center stays visible.",
  },
  "hint.color": {
    ru: "Некоторые красные и зелёные оттенки труднее различить. При 100% показана дейтеранопия.",
    en: "Some shades of red and green become harder to tell apart. At 100%, the simulation shows deuteranopia.",
  },
  "preview.note": {
    ru: "Симуляция приблизительная. Восприятие у каждого человека индивидуально.",
    en: "This simulation is approximate. Each person’s experience is different.",
  },
  "app.title": { ru: "Как видят другие", en: "How Others See" },
  "app.lead": {
    ru: "Фотография, какой её собирает оптика глаза.",
    en: "A photograph as the eye’s optics would form it.",
  },
  "locale.ru": { ru: "Русский", en: "Русский" },
  "locale.en": { ru: "English", en: "English" },
  "mode.advanced": { ru: "Сложно", en: "Advanced" },
  "readout.eye": { ru: "Глаз", en: "Eye" },
  "readout.residual": { ru: "Остаток", en: "Residual" },
  "readout.strehl": { ru: "Стрель", en: "Strehl" },
  "readout.rms": { ru: "Волна", en: "Wavefront" },
  "readout.busy": { ru: "Считаю", en: "Computing" },
  "readout.badeye": {
    ru: "Хрусталик и передняя камера не оставляют места сетчатке.",
    en: "The lens and anterior chamber leave no room for the retina.",
  },
  "readout.acc": {
    ru: "В этом возрасте доступно около {n} дптр аккомодации.",
    en: "At this age about {n} D of accommodation is available.",
  },
  "unit.mm": { ru: "мм", en: "mm" },
  "unit.d": { ru: "дптр", en: "D" },
  "unit.deg": { ru: "°", en: "°" },
  "unit.um": { ru: "мкм", en: "µm" },
  "unit.cm": { ru: "см", en: "cm" },
  "unit.nm": { ru: "нм", en: "nm" },
  "unit.ev": { ru: "EV", en: "EV" },
  "unit.none": { ru: "", en: "" },
  "unit.years": { ru: "лет", en: "yr" },
  "distance.far": { ru: "даль", en: "distance" },
  "scene.title": { ru: "Сцена", en: "Scene" },
  "scene.lead": {
    ru: "Снимок, на котором видно, как параметры глаза меняют свет.",
    en: "The picture the eye’s parameters act on.",
  },
  "scene.photo": { ru: "Выбрать фотографию", en: "Choose a photograph" },
  "scene.drop": { ru: "Или перетащите снимок на изображение.", en: "Or drop a picture onto the view." },
  "scene.chart": { ru: "Таблица", en: "Chart" },
  "scene.lights": { ru: "Огни", en: "Lights" },
  "scene.grid": { ru: "Решётка", en: "Grating" },
  "scene.fov": { ru: "Поле зрения", en: "Field of view" },
  "scene.exposure": { ru: "Экспозиция", en: "Exposure" },
  "scene.file": { ru: "Снимок", en: "Photograph" },
  "presets.title": { ru: "Примеры", en: "Examples" },
  "preset.emmetrope": { ru: "Эмметропия", en: "Emmetropia" },
  "preset.myopia": { ru: "Миопия", en: "Myopia" },
  "preset.hyperopia": { ru: "Гиперметропия", en: "Hyperopia" },
  "preset.astigmatism": { ru: "Астигматизм", en: "Astigmatism" },
  "preset.presbyopia": { ru: "Пресбиопия", en: "Presbyopia" },
  "preset.keratoconus": { ru: "Кератоконус", en: "Keratoconus" },
  "preset.cataract": { ru: "Катаракта", en: "Cataract" },
  "preset.diffraction": { ru: "Дифракционный предел", en: "Diffraction limit" },
  "pupil.title": { ru: "Зрачок", en: "Pupil" },
  "pupil.lead": {
    ru: "Узкий зрачок отсекает край волнового фронта, и размытие слабеет.",
    en: "A smaller pupil clips the edge of the wavefront, so the blur falls.",
  },
  "pupil.diameter": { ru: "Диаметр", en: "Diameter" },
  "pupil.dx": { ru: "Сдвиг по горизонтали", en: "Horizontal shift" },
  "pupil.dy": { ru: "Сдвиг по вертикали", en: "Vertical shift" },
  "cornea.title": { ru: "Роговица", en: "Cornea" },
  "cornea.lead": {
    ru: "Передняя поверхность. Цилиндр здесь — астигматизм роговицы.",
    en: "The front surface. Cylinder here is corneal astigmatism.",
  },
  "cornea.r": { ru: "Радиус", en: "Radius" },
  "cornea.q": { ru: "Асферичность Q", en: "Asphericity Q" },
  "cornea.cyl": { ru: "Цилиндр", en: "Cylinder" },
  "cornea.axis": { ru: "Ось", en: "Axis" },
  "lens.title": { ru: "Хрусталик", en: "Crystalline lens" },
  "lens.lead": {
    ru: "Форма в покое. Аккомодация задаётся ниже и ограничена возрастом.",
    en: "Shape at rest. Accommodation is set below and limited by age.",
  },
  "lens.ra": { ru: "Передний радиус", en: "Anterior radius" },
  "lens.rp": { ru: "Задний радиус", en: "Posterior radius" },
  "lens.t": { ru: "Толщина", en: "Thickness" },
  "lens.n": { ru: "Показатель преломления", en: "Refractive index" },
  "eye.title": { ru: "Глаз", en: "Eye" },
  "eye.lead": {
    ru: "Длина от роговицы до сетчатки. Лишний миллиметр — примерно 2,8 дптр миопии.",
    en: "Cornea to retina. An extra millimetre is about 2.8 D of myopia.",
  },
  "eye.axial": { ru: "Длина оси", en: "Axial length" },
  "eye.acd": { ru: "Передняя камера", en: "Anterior chamber" },
  "eye.age": { ru: "Возраст", en: "Age" },
  "eye.stimulus": { ru: "Дистанция взгляда", en: "Viewing distance" },
  "eye.response": { ru: "Аккомодация", en: "Accommodation" },
  "eye.cataract": { ru: "Помутнение", en: "Opacification" },
  "eye.yellow": { ru: "Желтизна", en: "Yellowing" },
  "glasses.title": { ru: "Очки", en: "Glasses" },
  "glasses.lead": {
    ru: "Тонкая линза у роговицы. Подгоните её к строке «глаз» — остаток уйдёт к нулю.",
    en: "A thin lens at the cornea. Match it to the eye line and the residual goes to zero.",
  },
  "glasses.s": { ru: "Сфера", en: "Sphere" },
  "glasses.c": { ru: "Цилиндр", en: "Cylinder" },
  "glasses.a": { ru: "Ось", en: "Axis" },
  "hoa.title": { ru: "Аберрации", en: "Aberrations" },
  "hoa.lead": {
    ru: "Добавка в микрометрах на зрачке 6 мм, сверх анатомии и очков.",
    en: "Added micrometres over a 6 mm pupil, on top of the anatomy and the glasses.",
  },
  "hoa.defocus": { ru: "Дефокус", en: "Defocus" },
  "hoa.sph": { ru: "Сферическая", en: "Spherical" },
  "hoa.astig0": { ru: "Астигматизм 0°", en: "Astigmatism 0°" },
  "hoa.astig45": { ru: "Астигматизм 45°", en: "Astigmatism 45°" },
  "hoa.comaX": { ru: "Кома по горизонтали", en: "Horizontal coma" },
  "hoa.comaY": { ru: "Кома по вертикали", en: "Vertical coma" },
  "hoa.trefX": { ru: "Трефойл 0°", en: "Trefoil 0°" },
  "hoa.trefY": { ru: "Трефойл 30°", en: "Trefoil 30°" },
  "spectrum.title": { ru: "Спектр", en: "Spectrum" },
  "spectrum.lead": {
    ru: "Синий фокусируется ближе сетчатки, чем красный. Отсюда цветная кайма.",
    en: "Blue focuses in front of red. That is the coloured fringe.",
  },
  "spectrum.on": { ru: "Три длины волны", en: "Three wavelengths" },
  "spectrum.lca": { ru: "Хроматизм", en: "Chromatic aberration" },
  "spectrum.lambda": { ru: "Длина волны", en: "Wavelength" },
  "view.title": { ru: "Вид", en: "View" },
  "view.flat": { ru: "Плоский волновой фронт", en: "Flat wavefront" },
  "view.pupil": { ru: "Показывать зрачок", en: "Show the pupil" },
  "view.wave": { ru: "Показывать волновой фронт", en: "Show the wavefront" },
  "view.psf": { ru: "Показывать рассеяние", en: "Show the spread function" },
  "view.log": { ru: "Логарифм рассеяния", en: "Logarithmic spread" },
  "view.export": { ru: "Скачать параметры", en: "Download parameters" },
  "view.import": { ru: "Загрузить параметры", en: "Load parameters" },
  "inset.pupil": { ru: "Зрачок", en: "Pupil" },
  "inset.wave": { ru: "Волновой фронт", en: "Wavefront" },
  "inset.psf": { ru: "Рассеяние", en: "Spread" },
  "file.bad": { ru: "Файл не читается как изображение.", en: "That file is not a readable image." },
  "file.badjson": { ru: "В файле нет параметров глаза.", en: "That file has no eye parameters." },
  "app.note": {
    ru: "Схема, чтобы увидеть оптику. Не заключение о зрении.",
    en: "A schematic for seeing the optics. Not a judgement about sight.",
  },
} as const;

export type MessageKey = keyof typeof messages;

export function t(locale: Locale, key: MessageKey, vars?: Record<string, string>): string {
  let text: string = messages[key][locale];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, value);
  }
  return text;
}

export function formatNum(locale: Locale, value: number, digits: number): string {
  return new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatSigned(locale: Locale, value: number, digits: number): string {
  const body = formatNum(locale, Math.abs(value), digits);
  if (Math.abs(value) < 5 * 10 ** -(digits + 1)) return formatNum(locale, 0, digits);
  return `${value < 0 ? "−" : "+"}${body}`;
}

export function formatRx(locale: Locale, sphere: number, cylinder: number, axis: number): string {
  const s = formatSigned(locale, sphere, 2);
  if (Math.abs(cylinder) < 0.01) return s;
  return `${s} / ${formatSigned(locale, cylinder, 2)} × ${formatNum(locale, axis, 0)}°`;
}
