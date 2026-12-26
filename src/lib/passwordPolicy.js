export const UNMET_POLICY_MESSAGE = "Lütfen tüm şifre gereksinimlerini karşıla.";

export function passwordRules(policy, password = "") {
  const minLength = policy?.min_length || 6;
  return [
    {
      code: "min_length",
      label: `En az ${minLength} karakter`,
      met: password.length >= minLength,
      exceeded: false,
    },
  ];
}

export function passwordErrorMessage(err, _rules, fallback = "İşlem başarısız") {
  return err?.message || fallback;
}
