import DotCursor from "@/components/marketing-shell/DotCursor";
import MotionShell from "@/components/marketing-shell/MotionShell";
import SiteFooter from "@/components/marketing-shell/SiteFooter";
import SiteHeader from "@/components/marketing-shell/SiteHeader";

/** Frame for the public marketing pages: header, page, footer, with smooth scrolling. */
const DefaultLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <MotionShell>
      <div className="flex min-h-dvh flex-col bg-white text-foreground dark:bg-background">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <DotCursor />
      </div>
    </MotionShell>
  );
};

export default DefaultLayout;
