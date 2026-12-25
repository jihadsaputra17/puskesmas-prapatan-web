"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation } from "swiper/modules";
import Link from "next/link";
import { parseArticleImages } from "@/lib/article-images";

import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";

type Slide = {
  image: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  ctaHref?: string;
};

const defaultSlides: Slide[] = [
  {
    image: "/images/hero-pkm.jpg",
    title: "Puskesmas Prapatan",
    subtitle:
      "UPTD Pelayanan Kesehatan masyarakat Kota Balikpapan — siap melayani Anda dan keluarga dengan layanan yang aman, nyaman, dan terpercaya.",
    ctaLabel: "Profil puskesmas",
    ctaHref: "/profil",
  },
  {
    image: "/images/hero-1.jpg",
    title: "Pelayanan Kesehatan untuk Masyarakat",
    subtitle:
      "Puskesmas Prapatan berkomitmen memberikan layanan kesehatan prima, terjangkau, dan merata bagi seluruh warga Kota Balikpapan.",
    ctaLabel: "Lihat layanan",
    ctaHref: "/layanan",
  },
  {
    image: "/images/hero-2.jpg",
    title: "Layanan Poli Spesialis",
    subtitle:
      "Konsultasi kesehatan dengan tenaga medis profesional di berbagai poli spesialis yang tersedia.",
    ctaLabel: "Jadwal dokter",
    ctaHref: "/jadwal-dokter",
  },
  {
    image: "/images/hero-3.jpg",
    title: "Fasilitas & Lingkungan Puskesmas",
    subtitle:
      "Nikmati pelayanan kesehatan yang nyaman di Puskesmas Prapatan dengan fasilitas yang terus ditingkatkan.",
    ctaLabel: "Profil puskesmas",
    ctaHref: "/profil",
  },
  {
    image: "/images/hero-4.jpg",
    title: "Tenaga Medis Profesional",
    subtitle:
      "Dilayani oleh tenaga kesehatan yang berpengalaman dan siap memberikan pelayanan terbaik bagi Anda dan keluarga.",
    ctaLabel: "Lihat layanan",
    ctaHref: "/layanan",
  },
  {
    image: "/images/hero-5.jpg",
    title: "Layanan Unggulan Puskesmas",
    subtitle:
      "Berbagai layanan unggulan tersedia, mulai dari pemeriksaan umum, gigi, KIA, hingga laboratorium sederhana.",
    ctaLabel: "Lihat layanan",
    ctaHref: "/layanan",
  },
  {
    image: "/images/hero-6.jpg",
    title: "Kenyamanan & Keamanan Pasien",
    subtitle:
      "Puskesmas Prapatan mengutamakan kenyamanan dan keselamatan pasien dalam setiap pelayanan yang diberikan.",
    ctaLabel: "Info selengkapnya",
    ctaHref: "/profil",
  },
];

export default function HeroSlideshow({
  heroTitle,
  heroSubtitle,
  heroImages,
}: {
  heroTitle?: string;
  heroSubtitle?: string;
  heroImages?: string;
}) {
  const customImages = parseArticleImages(heroImages);

  const activeSlides: Slide[] =
    customImages.length > 0
      ? customImages.map((img, idx) => {
          const fallback = defaultSlides[idx % defaultSlides.length];
          return {
            image: img,
            title: idx === 0 && heroTitle ? heroTitle : fallback.title,
            subtitle: idx === 0 && heroSubtitle ? heroSubtitle : fallback.subtitle,
            ctaLabel: fallback.ctaLabel,
            ctaHref: fallback.ctaHref,
          };
        })
      : defaultSlides.map((slide, idx) =>
          idx === 0
            ? {
                ...slide,
                title: heroTitle || slide.title,
                subtitle: heroSubtitle || slide.subtitle,
              }
            : slide,
        );

  return (
    <section className="relative w-full">
      <Swiper
        modules={[Autoplay, Pagination, Navigation]}
        spaceBetween={0}
        slidesPerView={1}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        navigation
        loop={activeSlides.length > 1}
        className="hero-slideshow"
      >
        {activeSlides.map((slide, i) => (
          <SwiperSlide key={`${i}-${slide.image.slice(0, 24)}`}>
            <div
              className="relative flex min-h-[60vh] items-center bg-navy md:min-h-[75vh]"
              style={{
                backgroundImage: `linear-gradient(135deg, rgba(7,28,43,0.85) 0%, rgba(11,42,63,0.7) 50%, rgba(7,28,43,0.55) 100%), url("${slide.image}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              <div className="content-container relative z-10 w-full py-16 md:py-24">
                <div className="max-w-2xl px-14 sm:px-16">
                  <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                    {slide.title}
                  </h1>
                  <p className="mt-4 max-w-xl text-base leading-7 text-slate-200 sm:text-lg sm:leading-8">
                    {slide.subtitle}
                  </p>
                  {slide.ctaLabel && slide.ctaHref && (
                    <div className="mt-8 flex flex-wrap gap-3">
                      <Link href={slide.ctaHref} className="button-primary">
                        {slide.ctaLabel}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
