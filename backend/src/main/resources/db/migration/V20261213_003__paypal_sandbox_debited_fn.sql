CREATE OR REPLACE FUNCTION paypal_sandbox_total_debited(p_payer_email VARCHAR)
RETURNS NUMERIC(12, 2)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(SUM(total_amount), 0.00)::NUMERIC(12, 2)
    FROM onboarding_request
    WHERE paypal_payer_email = p_payer_email;
$$;

REVOKE ALL ON FUNCTION paypal_sandbox_total_debited(VARCHAR) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION paypal_sandbox_total_debited(VARCHAR) TO erp_runtime;
