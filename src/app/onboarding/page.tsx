

import { OnBoarding } from "@/components/Auth/OnBoarding";
import { AuthBackground } from "@/components/Auth/AuthBackground";


export default function OnBoardingPage() {
  return (
    <AuthBackground variant="signup">
      <OnBoarding />
    </AuthBackground>
  )
}