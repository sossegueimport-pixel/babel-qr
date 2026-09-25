# Deploy do Efí mTLS Gateway — Google Cloud Run (homologação)

Aprovado: Cloud Run, `southamerica-east1`, request-based billing, min instances 0, segredos no Secret Manager. Gateway **não** reescrito (usa `gateway/Dockerfile`). Nada financeiro sai do TouristTalk.

Executar no **Cloud Shell** do projeto Google Cloud (já tem `gcloud`, `docker` e Node), com o repositório clonado.

## 1. Preparação
```bash
PROJECT=<seu-projeto>; REGION=southamerica-east1
gcloud config set project $PROJECT
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com
gcloud artifacts repositories create tt --repository-format=docker --location=$REGION
gcloud iam service-accounts create tt-efi-gateway
SA=tt-efi-gateway@$PROJECT.iam.gserviceaccount.com
```

## 2. Segredos (nomes canônicos do código; valores nunca no chat/Git/imagem)
```bash
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create GATEWAY_HMAC_SECRET --data-file=-
printf '%s' '<client id sandbox>'     | gcloud secrets create EFI_CLIENT_ID --data-file=-
printf '%s' '<client secret sandbox>' | gcloud secrets create EFI_CLIENT_SECRET --data-file=-
base64 -w0 certificado-homologacao.p12 | gcloud secrets create EFI_CERTIFICATE_P12_BASE64 --data-file=-
rm certificado-homologacao.p12   # apague a cópia do Cloud Shell
for s in GATEWAY_HMAC_SECRET EFI_CLIENT_ID EFI_CLIENT_SECRET EFI_CERTIFICATE_P12_BASE64; do
  gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor; done
```
(Certificado com senha: criar também `EFI_CERTIFICATE_PASSPHRASE` e incluí-lo em `--set-secrets`.) 4 segredos = dentro da franquia de 6 versões ativas.

## 3. Build e deploy
```bash
IMAGE=$REGION-docker.pkg.dev/$PROJECT/tt/efi-gateway:fase03
gcloud builds submit --config gateway/cloudbuild.yaml --substitutions=_IMAGE=$IMAGE .
gcloud run deploy tt-efi-gateway --image $IMAGE --region $REGION \
  --service-account $SA --allow-unauthenticated \
  --min-instances 0 --max-instances 2 --cpu-throttling \
  --set-env-vars EFI_ENVIRONMENT=homologation \
  --set-secrets GATEWAY_HMAC_SECRET=GATEWAY_HMAC_SECRET:latest,EFI_CLIENT_ID=EFI_CLIENT_ID:latest,EFI_CLIENT_SECRET=EFI_CLIENT_SECRET:latest,EFI_CERTIFICATE_P12_BASE64=EFI_CERTIFICATE_P12_BASE64:latest
```
`--allow-unauthenticated` só abre a rede; a autorização continua sendo o HMAC anti-replay (sem relaxamento). `--max-instances 2` limita custo; o cache de nonces é por instância.

## 4. Provas de segurança (antes de ligar ao app)
```bash
GATEWAY_URL=$(gcloud run services describe tt-efi-gateway --region $REGION --format='value(status.url)') \
GATEWAY_HMAC_SECRET=$(gcloud secrets versions access latest --secret=GATEWAY_HMAC_SECRET) \
node gateway/verify-deploy.mjs
```
Esperado: HTTPS PASS, Healthcheck PASS, Browser/Sem assinatura/Assinatura inválida/Replay DENIED, Produção Efí DENIED, credenciais e certificado CONFIGURED.

## 5. Só depois
Cadastrar no TouristTalk (formulário seguro) `EFI_PIX_PROXY_URL` = URL do serviço e `EFI_PIX_PROXY_TOKEN` = mesmo valor de `GATEWAY_HMAC_SECRET`; chave Pix de homologação no painel. Então rodar os 6 testes reais (S2S, OAuth, mTLS, Create, Query, QR) — sem mock.

## Dívida técnica registrada
Renomear `EFI_PIX_PROXY_URL`/`EFI_PIX_PROXY_TOKEN` → `EFI_GATEWAY_URL`/`EFI_GATEWAY_HMAC_SECRET` após a homologação. Não fazer agora.
