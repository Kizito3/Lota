import { Label } from "@/components/ui/label";
import { cn } from "@/library/utils";

interface Props {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Label, control, hint and error for one form field.
 * The control should set `aria-describedby={`${id}-message`}` and `aria-invalid` itself.
 */
const FormField = ({ id, label, error, hint, optional, className, children }: Props) => {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-message`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-message`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export default FormField;
