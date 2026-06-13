import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { listSystemOptions } from "@/lib/phase1.functions";

type CreatableComboboxProps = {
  group: string;
  parentValue?: string | null;
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

export function CreatableCombobox({
  group,
  parentValue,
  value,
  onChange,
  placeholder = "اختر القيمة...",
  className,
  disabled = false,
}: CreatableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const { data: options = [] } = useQuery({
    queryKey: ["system-options"],
    queryFn: () => listSystemOptions(),
  });

  const filteredOptions = options.filter(
    (opt) =>
      opt.group === group && opt.is_active && (!parentValue || opt.parent_value === parentValue),
  );

  // We are not auto-creating settings from here anymore as requested by the user,
  // we just display the available options defined in the admin settings panel.

  const selectedOption = filteredOptions.find((opt) => opt.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between font-normal", className)}
          disabled={disabled}
        >
          {selectedOption ? (
            selectedOption.label
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput
            placeholder={`ابحث في ${placeholder}...`}
            value={searchValue}
            onValueChange={setSearchValue}
          />
          <CommandList>
            <CommandEmpty>
              <div className="flex flex-col items-center gap-2 p-4 text-center">
                <span className="text-sm text-muted-foreground">لم يتم العثور على نتائج.</span>
                <span className="text-xs text-muted-foreground">
                  الرجاء إضافتها من إعدادات النظام.
                </span>
              </div>
            </CommandEmpty>
            <CommandGroup>
              {filteredOptions.map((opt) => (
                <CommandItem
                  key={opt.id}
                  value={opt.label}
                  onSelect={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === opt.value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {opt.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
