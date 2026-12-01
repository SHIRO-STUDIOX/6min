import { AuthPanel } from "@/components/organisms/auth-panel";
import { AuthTerms } from "@/components/organisms/phone-login";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const query = await searchParams;
  return (
    <main className="h-full w-full overflow-auto flex flex-col items-center px-6 pt-6 pb-6 bg-[url('/images/redturtle050.jpg')] bg-cover bg-center bg-no-repeat">
      <div className="my-auto w-full flex justify-center">
        <AuthPanel
          returnTo={typeof query.returnTo === "string" ? query.returnTo : "/"}
        />
      </div>
      <div className="mt-6 w-full flex justify-center">
        <AuthTerms />
      </div>
    </main>
  );
}
