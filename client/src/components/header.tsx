import { Link, useLocation } from "wouter";
import { Building2, Users, UserCog, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Header() {
  const [location] = useLocation();

  const navItems = [
    {
      path: "/agent/select",
      label: "Agent",
      icon: UserCog,
      testId: "link-agent",
    },
    { path: "/", label: "Sessions", icon: Building2, testId: "link-dashboard" },
    { path: "/leads", label: "Leads", icon: Users, testId: "link-leads" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-card border-b-4 border-primary">
      <div className="flex h-28 items-center justify-between px-6 gap-4">
        <div className="flex items-center gap-8">
          <Link href="/">
            <div
              className="flex items-center gap-2 hover-elevate active-elevate-2 px-3 py-2 rounded transition-all cursor-pointer"
              data-testid="link-home"
            >
              <Building2 className="h-6 w-6 text-primary" />
              {/* MODIFIED: Add the new `font-logo` class */}
              <h1 className="text-xl font-logo uppercase tracking-tight">
                <u>Charney</u> <span className="text-primary">CRM</span>
              </h1>
            </div>
          </Link>

          <nav className="flex items-center gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.path;

              return (
                <Button
                  key={item.path}
                  variant={isActive ? "default" : "ghost"}
                  size="default"
                  className={cn(
                    "gap-2 uppercase font-bold tracking-wide text-xs",
                    isActive && "text-foreground",
                  )}
                  data-testid={item.testId}
                  asChild
                >
                  <Link href={item.path}>
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
