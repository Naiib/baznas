'use client';

import React from 'react';
import { ShieldCheck, MessageSquare, Clock, MapPin, ExternalLink, Phone, Users } from 'lucide-react';
import {
  BAZNAS_OFFICE_ADDRESS,
  BAZNAS_OPERATIONAL_HOURS,
  BAZNAS_PHONE,
  BAZNAS_WHATSAPP_PHONE,
  BAZNAS_WHATSAPP_PHONE_SECONDARY,
  BAZNAS_WHATSAPP_URL,
} from './public-portal-data';

export function PublicHelpdeskSection() {
  return (
    <section aria-label="Helpdesk dan informasi layanan" className="min-w-0 h-full flex flex-col">
      <div className="h-full flex-1 flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 text-left">
        {/* 1. Layanan 100% Bebas Biaya (Anti-Pungli & Integritas) */}
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
          <div className="size-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck className="size-5.5" />
          </div>
          <div className="space-y-1 text-emerald-950">
            <div className="inline-flex items-center gap-1 rounded bg-emerald-200/90 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-900">
              Komitmen Integritas
            </div>
            <h3 className="text-sm font-black text-emerald-950">
              Layanan 100% Bebas Biaya (Anti-Pungli)
            </h3>
            <p className="text-xs text-emerald-900 font-medium leading-relaxed">
              Seluruh proses pendaftaran, asesmen, verifikasi berkas, hingga pencairan bantuan <strong>tidak dipungut biaya apapun</strong>. Waspadai segala bentuk penipuan yang mengatasnamakan amil BAZNAS.
            </p>
          </div>
        </div>

        {/* 2. Layanan Informasi & WhatsApp Admin BAZNAS */}
        <div className="flex-1 flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100/90 px-3 py-1 text-xs font-black text-emerald-950 shadow-xs">
              <MessageSquare className="size-3.5 text-emerald-800" />
              <span>Layanan Helpdesk &amp; Konsultasi</span>
            </div>

            <h3 className="text-base font-black text-slate-950">
              Pusat Bantuan Resmi BAZNAS
            </h3>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Butuh bantuan terkait persyaratan berkas atau status permohonan? Hubungi layanan konsultasi resmi BAZNAS Kota Tangerang.
            </p>

            <div className="space-y-2.5 pt-2 text-xs font-medium text-slate-700">
              <div className="flex items-start gap-2.5">
                <Clock className="size-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>{BAZNAS_OPERATIONAL_HOURS}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="size-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>Telepon/Hotline: {BAZNAS_PHONE} / {BAZNAS_WHATSAPP_PHONE_SECONDARY}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="size-4 shrink-0 text-emerald-700 mt-0.5" />
                <span className="leading-snug">{BAZNAS_OFFICE_ADDRESS}</span>
              </div>
            </div>

            {/* PIC Program Section */}
            <div className="mt-2 rounded-xl bg-white border border-emerald-200/80 p-2.5 space-y-1 text-[11px] text-slate-700">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                <Users className="size-3 text-emerald-700" />
                <span>Koordinator &amp; PIC Layanan BAZNAS:</span>
              </div>
              <p className="leading-tight text-slate-600">
                • <strong>Kesehatan:</strong> Azhari · <strong>Pendidikan:</strong> Aida
                <br />
                • <strong>Biaya Hidup &amp; Bedah Rumah:</strong> Welly · <strong>Modal Usaha:</strong> Haidar
              </p>
            </div>
          </div>

          <div className="pt-3 space-y-2">
            <a
              href={BAZNAS_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 shadow-sm transition-all"
            >
              <MessageSquare className="size-4" />
              <span>Chat WhatsApp ({BAZNAS_WHATSAPP_PHONE})</span>
              <ExternalLink className="size-3.5 ml-1" />
            </a>

            <a
              href={`https://wa.me/62${BAZNAS_WHATSAPP_PHONE_SECONDARY.replace(/^0/, '')}?text=Assalamu%27alaikum%20Admin%20BAZNAS%20Kota%20Tangerang,%20saya%20ingin%20berkonsultasi%20mengenai%20layanan%20bantuan`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-800 shadow-xs transition-all"
            >
              <Phone className="size-3.5 text-emerald-800" />
              <span>Hotline 2 WhatsApp ({BAZNAS_WHATSAPP_PHONE_SECONDARY})</span>
              <ExternalLink className="size-3 ml-1" />
            </a>

            <p className="mt-1 text-center text-[11px] text-slate-500 font-medium">
              Kanal resmi pengaduan &amp; layanan BAZNAS Kota Tangerang
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
