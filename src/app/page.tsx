import { redirect } from "next/navigation";

export default function Home() {
  // Uygulama kök rotasını login sayfasına yönlendir
  redirect("/login");
}
