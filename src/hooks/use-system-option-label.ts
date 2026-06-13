import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listSystemOptions } from "@/lib/phase1.functions";

export function useSystemOptionLabel(group: string) {
  const listOptionsFn = useServerFn(listSystemOptions);

  const { data: options = [], isLoading } = useQuery({
    queryKey: ["system-options"],
    queryFn: () => listOptionsFn(),
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  const getLabel = (value: string | null | undefined) => {
    if (!value) return "—";
    const option = options.find((o) => o.group === group && o.value === value);
    return option ? option.label : value;
  };

  const getOptions = () => {
    return options
      .filter((o) => o.group === group && o.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
  };

  return { getLabel, getOptions, isLoading, options };
}
