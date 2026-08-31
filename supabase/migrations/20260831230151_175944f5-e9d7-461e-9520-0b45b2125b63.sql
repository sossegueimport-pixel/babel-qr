ALTER TYPE public.support_request_status ADD VALUE IF NOT EXISTS 'ASSIGNED';
ALTER TYPE public.support_request_status ADD VALUE IF NOT EXISTS 'ACTIVE';
ALTER TYPE public.support_request_status ADD VALUE IF NOT EXISTS 'PAUSED';