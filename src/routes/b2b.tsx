import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";

const URL = "https://touristtalk.com.br/b2b";
const TITLE = "B2B multilingual sales by QR code · 扫码商务多语言洽谈 — TouristTalk";
const DESC =
  "Close deals with Chinese and global buyers in 27 languages. Buyers scan a QR code (WeChat works) and talk on their own phone. 扫码即可用中文洽谈，买家免费，无需下载应用。";

type L = "en" | "zh";
const C = {
  en: {
    tag: "B2B · Trade · Export · Hospitality",
    h1: "Sell to Chinese and global buyers in their language",
    sub: "TouristTalk is a multilingual customer service system by QR code. Your buyer scans with the phone camera or the WeChat scanner, picks Mandarin, English or any of 27 languages, and talks to your team in real time. No app, no interpreter fees.",
    demo: "Try the 30-second demo", cta: "Create free business account",
    usesT: "Built for businesses that sell across languages",
    uses: [
      ["🏢", "Trade fairs & booths", "Canton Fair, expos and congresses: one QR on the counter serves many buyers at once."],
      ["🤝", "Sourcing & B2B meetings", "Prices, specs, lead times and samples — each side speaks its own language."],
      ["🏨", "Hotels, outlets & restaurants", "Serve Chinese tour groups and international guests across rooms, tables and stores."],
      ["🏖️", "Small vendors to large venues", "Kiosk, taxi, boat tour or convention centre: same QR, one person or a whole team."],
    ],
    wcT: "How it works with WeChat",
    wc: ["Print your QR display (EN · 中文 · PT · ES) from the dashboard.", "The buyer scans with WeChat or the camera — the page opens in Mandarin.", "If WeChat blocks the microphone, tap “Open in browser”. The buyer never pays or installs anything."],
    costT: "Interpreter vs TouristTalk",
    cost: [["On-site interpreter", "Typically hundreds of dollars per day, booked in advance, one language."], ["TouristTalk", "Prepaid minutes only when you talk. No subscription, 27 languages, many buyers at once."]],
    faqT: "Questions from business owners",
    faq: [
      ["Does the buyer pay?", "No. Buyers and visitors use it free. Only the business buys prepaid minutes."],
      ["How do I pay?", "Prepaid minutes, no subscription. International cards in USD/EUR/GBP, or Pix in Brazil. Alipay/WeChat Pay are not available yet."],
      ["Which languages?", "27, including Mandarin (Simplified and Traditional), Cantonese, English, Spanish, Arabic, Japanese, Korean, German, French and Portuguese."],
      ["Is it an app?", "No. It runs in the browser on both phones."],
    ],
  },
  zh: {
    tag: "B2B · 外贸 · 展会 · 酒店服务",
    h1: "用对方的语言，与中国及全球买家洽谈成交",
    sub: "TouristTalk 是一套扫码多语言客户服务系统。买家用手机相机或微信扫一扫，选择中文、英文等27种语言，即可与您的团队实时沟通。无需下载应用，无需聘请翻译。",
    demo: "体验30秒演示", cta: "免费注册企业账户",
    usesT: "为跨语言销售的企业打造",
    uses: [
      ["🏢", "展会与展位", "广交会、博览会和大会：柜台上一个二维码，同时服务多位买家。"],
      ["🤝", "采购与商务洽谈", "价格、规格、交期和样品——双方各说自己的语言。"],
      ["🏨", "酒店、奥特莱斯与餐厅", "在客房、餐桌和门店接待中国旅行团及国际客人。"],
      ["🏖️", "从小商户到大型场馆", "海滩小亭、出租车、游船或会展中心：同一个二维码，一人或整个团队都能用。"],
    ],
    wcT: "如何在微信中使用",
    wc: ["在后台打印多语言二维码立牌（EN · 中文 · PT · ES）。", "买家用微信或相机扫码，页面以中文打开。", "如微信限制麦克风，请点击“在浏览器打开”。买家无需付费，也无需安装任何应用。"],
    costT: "现场翻译 vs TouristTalk",
    cost: [["现场翻译", "通常每天数百美元，需提前预约，仅限一种语言。"], ["TouristTalk", "预付分钟，仅在通话时计费。无订阅，27种语言，可同时服务多位买家。"]],
    faqT: "企业常见问题",
    faq: [
      ["买家需要付费吗？", "不需要。买家和访客免费使用，只有企业购买预付分钟。"],
      ["如何付款？", "预付分钟，无订阅。支持美元/欧元/英镑国际信用卡，巴西可用 Pix。暂不支持支付宝/微信支付。"],
      ["支持哪些语言？", "27种，包括简体及繁体中文、粤语、英语、西班牙语、阿拉伯语、日语、韩语、德语、法语和葡萄牙语。"],
      ["需要下载应用吗？", "不需要，双方手机浏览器即可使用。"],
    ],
  },
} as const;

export const Route = createFileRoute("/b2b")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "B2B translator, talk to Chinese buyers, trade show interpreter alternative, WeChat QR translation, export sales multilingual, 外贸翻译, 广交会展位翻译, 展位扫码实时翻译, 中文商务沟通" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_US" },
      { property: "og:locale:alternate", content: "zh_CN" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: URL },
      { rel: "alternate", hrefLang: "en", href: URL },
      { rel: "alternate", hrefLang: "zh-Hans", href: URL },
      { rel: "alternate", hrefLang: "x-default", href: URL },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "Service",
        name: "TouristTalk B2B — multilingual sales by QR code / 扫码商务多语言洽谈",
        serviceType: "B2B multilingual customer service by QR code",
        audience: { "@type": "BusinessAudience", name: "Exporters, trade fair exhibitors, hotels, retailers" },
        areaServed: "Worldwide",
        availableLanguage: ["en", "zh-Hans", "zh-Hant", "yue", "pt", "es"],
        provider: { "@type": "Organization", name: "TouristTalk", url: "https://touristtalk.com.br" },
        url: URL, description: DESC,
      }),
    }],
  }),
  component: B2B,
});

function B2B() {
  const [l, setL] = useState<L>("en");
  const c = C[l];
  return (
    <SitePage>
      <div lang={l === "zh" ? "zh-Hans" : "en"}>
        <div className="mx-auto flex max-w-4xl justify-end gap-2 px-5 pt-6">
          {(["en", "zh"] as const).map((k) => (
            <button key={k} onClick={() => setL(k)} aria-pressed={l === k}
              className={`btn-base ${l === k ? "btn-primary" : "btn-secondary"} px-4 py-1.5 text-sm`}>
              {k === "en" ? "English" : "中文"}
            </button>
          ))}
        </div>
        <section className="mx-auto max-w-4xl px-5 pt-8 pb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{c.tag}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">{c.h1}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">{c.sub}</p>
          <div className="mt-8 grid gap-3 sm:mx-auto sm:max-w-md sm:grid-cols-2">
            <Link to="/demo" className="btn-base btn-secondary w-full">{c.demo}</Link>
            <Link to="/auth" className="btn-base btn-primary w-full">{c.cta}</Link>
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-5 py-10">
          <h2 className="text-2xl font-bold">{c.usesT}</h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {c.uses.map(([i, t, d]) => (
              <li key={t} className="card-soft p-5"><p className="text-2xl" aria-hidden>{i}</p>
                <h3 className="mt-2 text-lg font-bold">{t}</h3><p className="mt-1 text-muted-foreground">{d}</p></li>
            ))}
          </ul>
        </section>
        <section className="mx-auto max-w-4xl px-5 py-10">
          <h2 className="text-2xl font-bold">{c.wcT}</h2>
          <ol className="mt-5 grid gap-3">
            {c.wc.map((s, i) => (
              <li key={s} className="card-soft flex items-center gap-3 p-4">
                <span className="brand-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-primary-foreground">{i + 1}</span>
                <span className="font-medium">{s}</span></li>
            ))}
          </ol>
        </section>
        <section className="mx-auto max-w-4xl px-5 py-10">
          <h2 className="text-2xl font-bold">{c.costT}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {c.cost.map(([t, d]) => (<div key={t} className="card-soft p-5"><h3 className="font-bold">{t}</h3><p className="mt-1 text-muted-foreground">{d}</p></div>))}
          </div>
        </section>
        <section className="mx-auto max-w-4xl px-5 py-10">
          <h2 className="text-2xl font-bold">{c.faqT}</h2>
          <dl className="mt-5 grid gap-3">
            {c.faq.map(([q, a]) => (<div key={q} className="card-soft p-5"><dt className="font-bold">{q}</dt><dd className="mt-1 text-muted-foreground">{a}</dd></div>))}
          </dl>
          <p className="mt-6 text-sm text-muted-foreground"><Link to="/trade-fairs" className="underline">Trade fairs & events / 展会与活动 →</Link></p>
        </section>
      </div>
    </SitePage>
  );
}
