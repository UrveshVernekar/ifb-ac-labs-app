"use client";

import React from "react";
import { useAuth } from "@/hooks/use-auth";
import { Building2, Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function LabSwitcher() {
  const { activeLab, availableLabs, setActiveLab } = useAuth();

  if (!activeLab) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-2 px-2.5 text-xs font-medium border-border/80 hover:bg-accent focus:outline-none"
        >
          <Building2 className="h-3.5 w-3.5 text-primary" />
          <span className="font-semibold text-foreground">{activeLab.lab_code}</span>
          <span className="text-muted-foreground hidden md:inline truncate max-w-[140px]">
            {activeLab.lab_name}
          </span>
          <ChevronsUpDown className="h-3 w-3 text-muted-foreground ml-auto opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 text-xs">
        <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          Operating Laboratory
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availableLabs.map((lab) => (
          <DropdownMenuItem
            key={lab.id}
            onClick={() => setActiveLab(lab)}
            className="flex items-center justify-between cursor-pointer py-2"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-foreground">
                {lab.lab_name} ({lab.lab_code})
              </span>
              <span className="text-[11px] text-muted-foreground">
                {lab.division} Division · {lab.location}
              </span>
            </div>
            {activeLab.id === lab.id && <Check className="h-4 w-4 text-primary shrink-0" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
