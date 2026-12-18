import Logo from "@/components/ui/Logo";

const OnboardingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-dvh flex-col bg-white dark:bg-background">
      <header className="px-5 py-6 sm:px-10">
        <Logo />
      </header>
      <main className="flex flex-1 justify-center px-5 pb-16 pt-4 sm:px-10 sm:pt-10">
        <div className="w-full max-w-xl">{children}</div>
      </main>
    </div>
  );
};

export default OnboardingLayout;
