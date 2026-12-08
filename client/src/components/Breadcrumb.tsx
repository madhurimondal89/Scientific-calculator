import { Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  category?: string;
  calculatorName?: string;
  items?: BreadcrumbItem[];
}

export function Breadcrumb({ category, calculatorName, items }: BreadcrumbProps) {
  if (items && items.length > 0) {
    const categoryItem = items[1];
    const lastItem = items[items.length - 1];
    return (
      <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-6" data-testid="breadcrumb">
        <Link
          href={items[0]?.href || "/"}
          className="hover:text-foreground flex items-center hover-elevate active-elevate-2 rounded px-2 py-1 -ml-2"
          data-testid="breadcrumb-home"
        >
          <Home className="h-4 w-4" />
        </Link>
        {categoryItem && (
          <>
            <ChevronRight className="h-4 w-4" />
            <Link
              href={categoryItem.href || "/"}
              className="hover:text-foreground font-medium hover-elevate active-elevate-2 rounded px-2 py-1"
              data-testid="breadcrumb-category"
            >
              {categoryItem.label}
            </Link>
          </>
        )}
        {lastItem && items.length > 2 && (
          <>
            <ChevronRight className="h-4 w-4" />
            <span className="text-foreground">{lastItem.label}</span>
          </>
        )}
      </nav>
    );
  }

  // Convert category name to slug (e.g., "AC Circuits" -> "ac-circuits")
  const categorySlug = (category || "").toLowerCase().replace(/\s+/g, '-').replace(/&/g, 'and');
  
  return (
    <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-6" data-testid="breadcrumb">
      <Link 
        href="/"
        className="hover:text-foreground flex items-center hover-elevate active-elevate-2 rounded px-2 py-1 -ml-2" 
        data-testid="breadcrumb-home"
      >
        <Home className="h-4 w-4" />
      </Link>
      <ChevronRight className="h-4 w-4" />
      <Link
        href={`/category/${categorySlug}`}
        className="hover:text-foreground font-medium hover-elevate active-elevate-2 rounded px-2 py-1"
        data-testid="breadcrumb-category"
      >
        {category}
      </Link>
      <ChevronRight className="h-4 w-4" />
      <span className="text-foreground">{calculatorName}</span>
    </nav>
  );
}
