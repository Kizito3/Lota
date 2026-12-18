import Logo from "@/components/ui/Logo";

const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="grid min-h-dvh bg-white dark:bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>
      </div>

      <aside
        aria-hidden="true"
        className="relative m-3 hidden overflow-hidden rounded-[1.75rem] bg-grain-emerald lg:block"
      >
        <div className="absolute inset-0 flex flex-col justify-end p-12 text-primary-foreground">
          <p className="max-w-md font-display text-5xl leading-[1.05] tracking-tight">
            Know your numbers. Grow with confidence.
          </p>
          <p className="mt-4 max-w-sm text-base text-primary-foreground/80">
            Sales, stock, customers and staff for your business, in one place you can check from
            your phone.
          </p>
        </div>
      </aside>
    </div>
  );
};

export default AuthLayout;
