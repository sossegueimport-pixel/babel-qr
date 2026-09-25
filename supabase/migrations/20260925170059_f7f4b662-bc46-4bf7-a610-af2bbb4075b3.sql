UPDATE public.provider_credentials
SET config = config - 'productionClientId' - 'productionClientSecret' - 'productionCertificate'
  - 'homologationClientId' - 'homologationClientSecret' - 'homologationCertificate' - 'pixProxyToken',
    updated_at = now()
WHERE provider = 'efi';