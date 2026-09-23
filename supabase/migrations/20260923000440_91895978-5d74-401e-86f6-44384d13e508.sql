ALTER TABLE public.payments ALTER COLUMN merchant_id DROP NOT NULL;
COMMENT ON COLUMN public.payments.merchant_id IS 'Estabelecimento pagador; nulo quando a compra é de um pacote pessoal (turista).';