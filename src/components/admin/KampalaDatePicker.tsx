import { CalendarDays } from "lucide-react";
import { format, parse } from "date-fns";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function KampalaDatePicker({ value, onChange, id }: { value: string; onChange: (value: string) => void; id: string }) {
  const selected = value ? parse(value, "yyyy-MM-dd", new Date()) : undefined;
  return <Popover><PopoverTrigger asChild><Button id={id} variant="outline" className="w-full justify-start font-normal"><CalendarDays />{selected ? format(selected, "d MMM yyyy") : "Select date"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" {...(selected ? { selected } : {})} onSelect={date => { if (date) onChange(format(date, "yyyy-MM-dd")); }} className="pointer-events-auto p-3" /></PopoverContent></Popover>;
}
