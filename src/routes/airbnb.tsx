import { createFileRoute, Link } from "@tanstack/react-router";
import { SitePage } from "@/components/site/SiteShell";
import { AIRBNB_NICHE, SEGMENT_CONTEXT } from "@/lib/seo/segment-context";
import { nicheJsonLd } from "@/lib/niches";
import { siteEntityGraph } from "@/lib/seo/entity";
import { useI18n } from "@/lib/i18n";
import { track } from "@/lib/analytics";

const SITE = "https://touristtalk.com.br";
const PAGE_URL = `${SITE}/airbnb`;
const TITLE = "Airbnb & Temporada: Atendimento em 27 Idiomas + Blindagem ID Guardian — TouristTalk";
const DESCRIPTION =
  "Proteção bilateral contra golpes reais no Airbnb (contas roubadas, mineração de cripto, festas, câmeras ocultas e anúncios falsos) + atendimento remoto por QR Code em 27 idiomas sem baixar app.";

export const Route = createFileRoute("/airbnb")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [...siteEntityGraph(), ...nicheJsonLd(AIRBNB_NICHE)["@graph"]],
        }),
      },
    ],
  }),
  component: AirbnbPage,
});

const HOST_THREATS = [
  {
    icon: "⚡",
    ptTitle: "Fazendas clandestinas de criptomoedas",
    enTitle: "Illegal crypto-mining farms",
    ptPain: "Criminosos alugam imóveis por semanas para instalar máquinas de mineração com luz inclusa na diária — gerando contas acima de R$ 8 mil, 'gatos' elétricos e risco de incêndio.",
    enPain: "Criminals book rentals for weeks to run high-power crypto rigs on included utilities — leaving hosts with massive power bills, illegal wiring and fire hazards.",
    ptFix: "ID Guardian Ouro (Liveness 3D + CPF/Documento real) elimina perfis descartáveis e garante responsabilização civil imediata via Hash PGCC/GCC.",
    enFix: "ID Guardian Gold (3D Liveness + verified ID) eliminates disposable accounts and ensures immediate legal accountability via signed consent hashes.",
  },
  {
    icon: "🚨",
    ptTitle: "Furtos e arrombamentos com contas roubadas",
    enTitle: "Thefts & break-ins with stolen accounts",
    ptPain: "Quadrilhas usam documentos falsos ou compram contas verificadas roubadas para entrar na portaria, esvaziar o imóvel e até arrombar apartamentos vizinhos.",
    enPain: "Organized groups use forged IDs or stolen verified accounts to get past building security, strip the unit and even break into neighboring apartments.",
    ptFix: "Prova de vida 3D antes de liberar a senha da fechadura + QR Code Access federado com a portaria do condomínio (Anti-Passback + expiração no check-out).",
    enFix: "3D biometric check before releasing smart-lock codes + building gate QR federation (Anti-Passback + auto-expiry at check-out).",
  },
  {
    icon: "🏦",
    ptTitle: "Base para golpes e lavagem de dinheiro",
    enTitle: "Hubs for scams & money laundering",
    ptPain: "O crime organizado utiliza locações curtas como centrais temporárias de estelionato ou reservas simuladas entre contas de 'laranjas'.",
    enPain: "Organized crime uses short-term rentals as pop-up scam call centers or fake bookings between mule accounts to launder money.",
    ptFix: "Trava biométrica soberana + trilha imutável assinada em criptografia pós-quântica (PQC) afasta criminosos antes mesmo da entrada.",
    enFix: "Sovereign biometric gating + immutable post-quantum signed audit trail deters criminal operators before arrival.",
  },
  {
    icon: "💳",
    ptTitle: "Chargeback, festas e extorsão por avaliação",
    enTitle: "Chargebacks, parties & review extortion",
    ptPain: "Cartões clonados, estornos pós-check-in, festas clandestinas com multas de R$ 2 mil a R$ 10 mil+ e chantagem com ameaça de avaliação negativa.",
    enPain: "Cloned cards, post-check-in chargebacks, unauthorized parties causing heavy HOA fines, and guests threatening bad reviews for refunds.",
    ptFix: "Prova criptográfica irrefutável (IDG_CAPTURE_PROOF + aceite das regras da casa + log de portaria) + limite de ocupantes 1:N.",
    enFix: "Irrefutable cryptographic evidence (biometric proof + signed house rules + gate entry logs) + 1:N guest capacity enforcement.",
  },
];

const GUEST_THREATS = [
  {
    icon: "📷",
    ptTitle: "Câmeras escondidas e invasão de privacidade",
    enTitle: "Hidden cameras & privacy invasion",
    ptDesc: "Microcâmeras ocultas em tomadas, detectores de fumaça ou roteadores — instaladas por anfitriões mal-intencionados ou hóspedes anteriores.",
    enDesc: "Micro-cameras hidden in outlets, smoke detectors or routers — planted by bad actors or previous guests.",
    ptFix: "Proteção bilateral: Anfitrião Verificado ID Guardian Ouro + rastreabilidade exata de cada hóspede e diarista que esteve no imóvel.",
    enFix: "Bilateral trust: ID Guardian Gold Verified Hosts + exact audit trail of every previous guest and cleaning staff who entered the property.",
  },
  {
    icon: "🎣",
    ptTitle: "Golpe do anúncio falso e Pix fora da plataforma",
    enTitle: "Fake listings & off-platform payment scams",
    ptDesc: "Golpistas clonam fotos de imóveis reais com preços abaixo do mercado e convencem a vítima a pagar fora do aplicativo para 'evitar taxas'.",
    enDesc: "Scammers clone real property photos at below-market rates and lure victims into paying off-platform via instant transfer.",
    ptFix: "Selo Anfitrião Verificado + Encontro Seguro (validação mútua presencial ou remota) impede perfis anônimos.",
    enFix: "Verified Host credential + Safe Encounter mutual verification stops anonymous scammers cold.",
  },
  {
    icon: "📡",
    ptTitle: "Sequestro de dados na rede Wi-Fi",
    enTitle: "Wi-Fi router hijacking & traffic sniffing",
    ptDesc: "Invasores alteram o roteador durante uma estadia para interceptar senhas bancárias e cartões dos hóspedes seguintes.",
    enDesc: "Attackers tamper with the rental router during a stay to intercept banking logins and card data of future guests.",
    ptFix: "Rastreabilidade de ocupantes + tráfego criptografado Zero-Trust TLS 1.3 Pós-Quântico (X25519MLKEM768) nas jornadas ID Guardian e TouristTalk.",
    enFix: "Occupant accountability + Zero-Trust Post-Quantum TLS 1.3 (X25519MLKEM768) across ID Guardian and TouristTalk sessions.",
  },
];

const FLOW_STEPS = [
  {
    n: "01",
    ptTitle: "Pré-Check-in Biométrico (30s)",
    enTitle: "30-Second Biometric Pre-Check-in",
    ptDesc: "Após a reserva, o hóspede valida Liveness 3D + Documento Oficial (ID Guardian) e aceita as regras da casa (proibição de mineração, festas e sublocação) via Hash PGCC — sem enviar foto de RG no WhatsApp.",
    enDesc: "After booking, guests complete 3D Liveness + Official ID check (ID Guardian) and sign house rules (no crypto mining, parties or subletting) via verifiable consent hash — zero ID photos on WhatsApp.",
  },
  {
    n: "02",
    ptTitle: "Portaria do Condomínio & Fechadura (<1s)",
    enTitle: "Condo Gate & Smart Lock (<1s)",
    ptDesc: "O QR Code Pass Guardian (1:1 ou 1:N familiar) é lido na portaria com tela VERDE, Anti-Passback e modo Offline. A senha da fechadura só é liberada após a identidade validada.",
    enDesc: "The Pass Guardian QR Code (1:1 or 1:N family) scans GREEN at the building gate with Anti-Passback and Offline mode. Smart-lock codes release only after identity approval.",
  },
  {
    n: "03",
    ptTitle: "Suporte Remoto em 27 Idiomas (TouristTalk)",
    enTitle: "Remote 27-Language Support (TouristTalk)",
    ptDesc: "Um QR Code discreto no imóvel conecta o hóspede estrangeiro direto ao anfitrião (mesmo à distância) por voz e texto em 27 idiomas, sem baixar app e sem trocar telefone pessoal.",
    enDesc: "A discreet in-property QR Code connects international guests straight to the host (even remotely) via real-time voice & text in 27 languages, with no app download or personal phone sharing.",
  },
];

function AirbnbPage() {
  const { locale, tx } = useI18n();
  const niche = locale === "en" ? { ...AIRBNB_NICHE, ...AIRBNB_NICHE.en } : AIRBNB_NICHE;
  const context = SEGMENT_CONTEXT.airbnb;

  return (
    <SitePage>
      {/* HERO DARK PREMIUM */}
      <section className="hero-dark-gradient border-b border-white/10 text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-200">
              🏡 {tx("Airbnb, Superhosts & Administradoras de Temporada", "Airbnb, Superhosts & Short-Term Rental Managers")}
            </span>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
              {tx(
                "Self check-in blindado contra fraudes reais + atendimento remoto em 27 idiomas.",
                "Fraud-proof self check-in + remote guest support in 27 languages."
              )}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {tx(
                "Proteja anfitriões, condomínios e hóspedes contra contas roubadas, fazendas clandestinas de criptomoedas, festas, câmeras ocultas e anúncios falsos com o ecossistema ID Guardian by PagCar + TouristTalk via QR Code.",
                "Protect hosts, condominiums and guests against stolen accounts, illegal crypto-mining farms, unauthorized parties, hidden cameras and fake listings with the ID Guardian by PagCar + TouristTalk QR Code ecosystem."
              )}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="btn-base btn-primary px-7"
                onClick={() => track("qr_creation_start", { from: "airbnb_hero" })}
              >
                {tx("Criar QR Code grátis (27 idiomas)", "Create free QR Code (27 languages)")}
              </Link>
              <a
                href="https://id-guardian.abacatedossantos.workers.dev/hotelaria"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-base border border-emerald-400/40 bg-emerald-500/15 px-6 text-emerald-100 hover:bg-emerald-500/25"
              >
                🛡️ {tx("Ativar Blindagem ID Guardian Ouro", "Activate ID Guardian Gold Shield")}
              </a>
              <Link to="/demo" className="btn-base border border-white/25 bg-white/10 px-6 text-white hover:bg-white/15">
                {tx("Testar tradução ao vivo", "Try live translation")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CRIMES CONTRA ANFITRIÕES E CONDOMÍNIOS */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="max-w-3xl">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-destructive">
            {tx("Dores reais do mercado de temporada", "Real-world short-term rental threats")}
          </p>
          <h2 className="mt-2 text-3xl font-extrabold">
            {tx("1. Crimes contra Anfitriões e Condomínios — e como blindar sua operação", "1. Crimes against Hosts & Buildings — and how to stop them")}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {tx(
              "Pedir foto de documento no WhatsApp não impede contas compradas nem protege seu patrimônio. Veja como o ID Guardian + TouristTalk neutraliza cada risco:",
              "Asking for ID photos on WhatsApp won't stop stolen accounts or protect your property. Here is how ID Guardian + TouristTalk neutralizes each threat:"
            )}
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {HOST_THREATS.map((item) => (
            <article key={item.ptTitle} className="card-soft flex flex-col p-6">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="text-2xl">{item.icon}</span>
                <h3 className="text-lg font-bold">{tx(item.ptTitle, item.enTitle)}</h3>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{tx(item.ptPain, item.enPain)}</p>
              <div className="mt-4 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-sm">
                <strong className="text-primary">{tx("Solução ID Guardian:", "ID Guardian Shield:")}</strong>{" "}
                <span className="text-foreground">{tx(item.ptFix, item.enFix)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CRIMES CONTRA HÓSPEDES (PROTEÇÃO BILATERAL) */}
      <section className="border-y border-border/60 bg-muted/35">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="max-w-3xl">
            <p className="font-display text-xs font-bold uppercase tracking-widest text-primary">
              {tx("Proteção Bilateral · Diferencial para Superhosts", "Bilateral Protection · Superhost Advantage")}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold">
              {tx("2. Crimes contra Hóspedes: confiança dos dois lados aumenta suas reservas", "2. Crimes against Guests: two-way trust drives more bookings")}
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {GUEST_THREATS.map((g) => (
              <article key={g.ptTitle} className="card-soft flex flex-col p-6">
                <span aria-hidden="true" className="text-2xl">{g.icon}</span>
                <h3 className="mt-3 text-lg font-bold">{tx(g.ptTitle, g.enTitle)}</h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{tx(g.ptDesc, g.enDesc)}</p>
                <p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs font-medium text-foreground">
                  ✓ {tx(g.ptFix, g.enFix)}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FLUXO INTEGRADO EM 3 PASSOS */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-primary">
            {tx("Fluxo completo de ponta a ponta", "End-to-end integrated workflow")}
          </p>
          <h2 className="mt-2 text-3xl font-extrabold">
            {tx("Da reserva confirmada ao check-out 5 estrelas em 3 passos", "From confirmed booking to 5-star check-out in 3 steps")}
          </h2>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {FLOW_STEPS.map((s) => (
            <li key={s.n} className="card-soft p-6">
              <span className="brand-gradient inline-flex h-10 w-10 items-center justify-center rounded-xl font-display text-sm font-extrabold text-primary-foreground">
                {s.n}
              </span>
              <h3 className="mt-4 text-lg font-bold">{tx(s.ptTitle, s.enTitle)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tx(s.ptDesc, s.enDesc)}</p>
            </li>
          ))}
        </ol>

        {/* ONDE COLOCAR O QR NO IMÓVEL */}
        <div className="mt-12 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h3 className="text-xl font-bold">{tx("Onde colocar o QR Code TouristTalk no imóvel", "Where to place the TouristTalk QR Code in the rental")}</h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {context.placements.map((item) => (
              <li key={item.pt} className="border-l-2 border-primary pl-4 text-sm text-muted-foreground">
                {tx(item.pt, item.en)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CHECKLIST DE BOAS PRÁTICAS */}
      <section className="border-y border-border/60 bg-muted/35">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-2xl font-extrabold sm:text-3xl">
            {tx("3. Checklist prático de prevenção (Anfitriões & Hóspedes)", "3. Practical safety checklist (Hosts & Guests)")}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <article className="card-soft p-6">
              <h3 className="text-lg font-bold text-primary">🔑 {tx("Para Anfitriões e Administradoras", "For Hosts & Property Managers")}</h3>
              <ul className="mt-4 grid gap-2.5 text-sm text-muted-foreground">
                <li>• {tx("Nunca aceite pagamentos ou negociações fora do chat oficial da plataforma.", "Never accept payments or negotiations outside the official platform chat.")}</li>
                <li>• {tx("Faça inventário fotográfico antes de cada reserva e guarde notas fiscais dos bens.", "Keep a photo inventory before every stay and store receipts for valuable items.")}</li>
                <li>• {tx("Proíba expressamente nas regras da casa a mineração de criptomoedas e carregamento de veículos elétricos (registrado no Hash PGCC).", "Explicitly ban crypto-mining and EV charging in your house rules (recorded via verifiable consent hash).")}</li>
                <li>• {tx("Substitua fotos de RG no WhatsApp pelo Pré-Check-in ID Guardian Ouro + QR na portaria.", "Replace WhatsApp ID photos with ID Guardian Gold Pre-Check-in + building gate QR.")}</li>
              </ul>
            </article>
            <article className="card-soft p-6">
              <h3 className="text-lg font-bold text-primary">🧳 {tx("Para Hóspedes e Viajantes", "For Guests & Travelers")}</h3>
              <ul className="mt-4 grid gap-2.5 text-sm text-muted-foreground">
                <li>• {tx("Jamais transfira Pix ou pagamentos fora do aplicativo oficial; desconfie de preços muito abaixo da média.", "Never send money outside the official app; beware listings priced far below market rates.")}</li>
                <li>• {tx("Prefira Anfitriões Verificados ID Guardian Ouro e imóveis com suporte TouristTalk em 27 idiomas.", "Choose ID Guardian Gold Verified Hosts and rentals offering 27-language TouristTalk support.")}</li>
                <li>• {tx("Ao chegar, faça uma varredura rápida com a lanterna do celular em objetos apontados para cama/chuveiro para checar reflexos de lentes.", "Upon arrival, scan objects facing beds or showers with your phone flashlight to spot hidden lenses.")}</li>
                <li>• {tx("Evite operações bancárias sensíveis em Wi-Fi aberto sem proteção.", "Avoid sensitive banking operations on unprotected open Wi-Fi networks.")}</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* FAQ BILÍNGUE */}
      <section className="mx-auto max-w-4xl px-5 py-16">
        <h2 className="text-2xl font-extrabold sm:text-3xl">{tx("Perguntas frequentes sobre Airbnb & Temporada", "Frequently asked questions for Airbnb & Rentals")}</h2>
        <dl className="mt-6 grid gap-4">
          {niche.faq.map((f) => (
            <div key={f.q} className="card-soft p-5">
              <dt className="font-bold">{f.q}</dt>
              <dd className="mt-2 text-sm text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/auth" className="btn-base btn-primary px-7">
            {tx("Criar meu QR Code grátis", "Create my free QR Code")}
          </Link>
          <a
            href="https://id-guardian.abacatedossantos.workers.dev/hotelaria"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-base btn-secondary px-7"
          >
            🛡️ {tx("Conhecer ID Guardian para Airbnb", "Explore ID Guardian for Airbnb")}
          </a>
        </div>
      </section>
    </SitePage>
  );
}
