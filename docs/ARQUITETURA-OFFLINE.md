# TouristTalk — Online First + Offline Contingency

Complemento integrante da Parte 1. O modo online (Azure) é o produto principal.
O modo offline é **plano de continuidade**, nunca substituto — e usa o mesmo CORE:
mesma identidade, mesmas organizações, mesmo QR, mesmo billing.

## Slots adicionados ao CORE

```
CORE
├── Connectivity            src/lib/core/connectivity.ts
├── Communication
│   ├── Online (Azure)      src/lib/core/communication/{service,azure}.server.ts
│   └── Local               src/lib/core/communication/local/*
│        ├── WiFiLocal   ├── WiFiDirect   └── Bluetooth
├── Translation             src/lib/core/translation/{types,service}.ts
│   ├── AzureOnlineProvider
│   └── OfflineTranslationProvider  (interface — motor NÃO escolhido)
└── Offline                 src/lib/core/offline/*
    ├── license.ts   (OfflineLicense assinada + verificação)
    ├── device.ts    (DeviceBinding)
    ├── packages.ts  (OfflineLanguagePack: manifesto, checksum, assinatura, versões)
    └── sync.ts      (SyncService idempotente)
```

Entitlement offline e separação de custo online/offline vivem onde já existiam:
`core/entitlements.ts` (`OfflineEntitlement`, `canUseOffline`) e `core/usage.ts`
(`mode: "online" | "offline"`, custo de provedor zero no offline).

## Decisão de modo

```
Internet? ── SIM → Online (Azure)
          └─ NÃO → LocalCommunicationService
                     → Wi-Fi local → Wi-Fi Direct → Bluetooth
```

A interface nunca escolhe transporte nem motor: pergunta ao
`TranslationService` / `LocalCommunicationService`.

## Matriz de capacidade (a validar em aparelho real)

| Plataforma | Online (Azure) | Tradução offline | Comunicação local |
|---|---|---|---|
| Android — PWA Chrome | suportado | depende do motor escolhido | **necessita aplicação nativa** (Wi-Fi Direct/Bluetooth par a par não expostos ao navegador) |
| iOS — PWA Safari | suportado | depende do motor escolhido | **necessita aplicação nativa** (sem Web Bluetooth, sem Wi-Fi Direct) |
| Navegador desktop Chrome | suportado | depende do motor escolhido | **necessita aplicação nativa** (sem descoberta local sem servidor de sinalização) |
| Aplicativo nativo (futuro) | suportado | suportado | suportado (mesmos contratos `LocalTransport`) |

Nenhum workaround inseguro foi criado: os transportes locais existem como
providers e declaram `requires_native_app` até que a camada nativa exista.
`WebRTC` sozinho não resolve descoberta local sem sinalização; por isso o
Wi-Fi local também está marcado como pendente de camada nativa.

## Segurança do pacote offline

```
Download (HTTPS) → checksum SHA-256 → assinatura → compatibilidade → instalar
```

Falhou qualquer etapa: **não instala** e a versão anterior continua funcionando
(`checkPackBeforeInstall`, `shouldUpdate`). Pacote comprometido é marcado
`revoked` pelo admin e o aparelho recebe a revogação ao voltar online.

Modelos **não** ficam no Git nem no servidor da aplicação: object storage/CDN
distribui o binário; o app server apenas autoriza e cataloga o manifesto.

## Offline é benefício de pacote PAGO

`core/offline/eligibility.ts` é a regra única:

| Situação | Offline |
|---|---|
| Demonstração / teste | bloqueado |
| Conta criada sem pacote | bloqueado |
| Passe diário pago (porta de entrada) | liberado |
| Passe 2/3 dias, semanal, mensal | liberado |
| Assinatura ativa | liberado |
| Créditos pagos ativos | conforme regra do plano |
| Pacote expirado | bloqueado |
| Estorno / cancelamento | revogado |
| Fraude / abuso | revogado |

O painel do comerciante mostra `🛡️ Modo Emergência Offline` (🟢 Preparado com
idiomas e validade, ou 🔴 Não preparado) — o usuário descobre isso ANTES de
ficar sem sinal, nunca durante. Mensagem comercial: online é o produto
principal, offline é seguro de emergência — nunca "tradutor gratuito".

## Antifraude do direito offline

Nunca `if (offline) allow`. A licença é ECDSA P-256 assinada pelo backend e
verificada localmente com: validade, device binding, idiomas licenciados,
nonce/licenseId contra replay, limite de uso do plano (`limits.maxSessions` /
`maxMinutes`) e lista de revogação. O consumo offline é registrado em uma
cadeia local encadeada por hash (`core/offline/counter.ts`): apagar, reordenar
ou editar um registro quebra a cadeia; relógio atrasado é detectado
(`clock_tampered`); copiar o pacote para outro aparelho falha no device
binding. Ao voltar online, a cadeia é sincronizada e o consumo contabilizado. Pagamento só acontece
online; o aparelho offline apenas consulta o entitlement já emitido.

## Privacidade

Conversa não é armazenada, nem online nem offline. A fila de sincronização
aceita apenas metadados (duração, idiomas, versão, erro, estado) —
`isSyncSafe` rejeita qualquer campo com áudio, transcrição ou credencial.

## Pendências deliberadas (Parte 2+)

1. Escolher o motor offline (licença comercial, tamanho, idiomas, STT/TTS,
   Android/iOS/PWA, desempenho) **antes** de definir qualquer arquivo de pacote.
2. Implementar `OfflineTranslationProvider` concreto para o motor escolhido.
3. Camada nativa para transportes locais reais.
4. Painel admin: planos offline (24h/3d/7d/30d), preços configuráveis,
   versões, revogação de pacote e estatísticas.
