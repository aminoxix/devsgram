import { LegalDocument } from "@/components/LegalDocument";
import { TERMS_OF_SERVICE } from "@/constants/legal";

export default function TermsOfServiceScreen() {
  return <LegalDocument content={TERMS_OF_SERVICE} />;
}
