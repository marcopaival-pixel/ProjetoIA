"use client"

import React from "react"
import { motion } from "framer-motion"
import { 
  BrainCircuit, 
  Activity, 
  Users, 
  Bot, 
  Cpu, 
  DollarSign, 
  AlertTriangle,
  MessageSquare
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import Link from "next/link"

export function NexusGlobalBar() {
  return (
    <div className="sticky top-0 z-50 w-full border-b border-indigo-500/20 bg-slate-950/80 backdrop-blur-md">
      <div className="flex h-16 items-center px-4 md:px-6 gap-4">
        {/* Logo / Status */}
        <div className="flex items-center gap-3 pr-4 border-r border-slate-800">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10">
            <BrainCircuit className="h-6 w-6 text-indigo-400" />
            <span className="absolute right-0 top-0 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          </div>
          <div className="hidden md:flex flex-col">
            <span className="text-sm font-bold text-slate-200 tracking-wider">ATHENAS CORE</span>
            <span className="text-xs text-emerald-400 font-medium">Online & Active</span>
          </div>
        </div>

        {/* Global Metrics Scrollable Container */}
        <div className="flex-1 overflow-x-auto scrollbar-hide flex items-center gap-6 px-2">
          
          <MetricItem 
            icon={<Users className="h-4 w-4 text-blue-400" />}
            label="Clientes Ativos"
            value="142"
          />
          
          <MetricItem 
            icon={<Bot className="h-4 w-4 text-purple-400" />}
            label="IAs Filhas"
            value="356"
          />
          
          <MetricItem 
            icon={<Cpu className="h-4 w-4 text-amber-400" />}
            label="Agentes Ativos"
            value="1,204"
          />
          
          <MetricItem 
            icon={<Activity className="h-4 w-4 text-emerald-400" />}
            label="Consumo Hoje"
            value="4.2M tokens"
          />
          
          <MetricItem 
            icon={<DollarSign className="h-4 w-4 text-green-400" />}
            label="Receita Dia"
            value="R$ 12.450"
          />

        </div>

        {/* Actions & Alerts */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-800">
          <Link href="/admin/alerts">
            <Button variant="ghost" size="icon" className="relative text-amber-500 hover:text-amber-400 hover:bg-amber-500/10">
              <AlertTriangle className="h-5 w-5" />
              <span className="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-red-500"></span>
            </Button>
          </Link>

          <Link href="/admin/nexus/command-room">
            <Button className="hidden md:flex bg-indigo-600 hover:bg-indigo-700 text-white gap-2 shadow-[0_0_15px_rgba(79,70,229,0.3)]">
              <MessageSquare className="h-4 w-4" />
              Conversar com Athenas
            </Button>
          </Link>
          
          <Link href="/admin/nexus/command-room">
            <Button variant="ghost" size="icon" className="md:hidden text-indigo-400">
              <MessageSquare className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}

function MetricItem({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <div className="p-1.5 rounded-md bg-slate-800/50 border border-slate-700/50">
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">{label}</span>
        <span className="text-sm font-bold text-slate-200">{value}</span>
      </div>
    </div>
  )
}
