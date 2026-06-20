"use client";

import { useSession, signOut } from "next-auth/react";
import { Bell, ChevronDown, LogOut, Settings, User } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { ChildAISelector } from "@/components/layout/child-ai-selector";

export function Header({ title }: { title?: string }) {
  const { data: session } = useSession();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className="h-16 border-b border-white/5 bg-[#0d0d14] flex items-center justify-between px-6 gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <ChildAISelector />
        {title && (
          <>
            <div className="hidden sm:block w-px h-6 bg-white/10" />
            <h1 className="text-white font-semibold text-lg truncate hidden sm:block">{title}</h1>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <button className="relative w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-500 rounded-full" />
        </button>

        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 transition"
          >
            <div className="w-8 h-8 rounded-full nexus-gradient flex items-center justify-center text-white text-sm font-bold">
              {session?.user?.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-white text-sm font-medium leading-none">
                {session?.user?.name ?? "Usuário"}
              </div>
              <div className="text-gray-500 text-xs mt-0.5">
                {session?.user?.email}
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-500" />
          </button>

          {showUserMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-52 bg-[#1a1a2e] border border-white/10 rounded-xl shadow-xl z-50 py-1">
                <Link
                  href="/dashboard/settings"
                  className="flex items-center gap-2 px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm"
                  onClick={() => setShowUserMenu(false)}
                >
                  <User className="w-4 h-4" />
                  Perfil
                </Link>
                <Link
                  href="/dashboard/settings"
                  className="flex items-center gap-2 px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 transition text-sm"
                  onClick={() => setShowUserMenu(false)}
                >
                  <Settings className="w-4 h-4" />
                  Configurações
                </Link>
                <div className="border-t border-white/10 my-1" />
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/5 transition text-sm"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
