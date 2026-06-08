import React, { useEffect, useState, useMemo } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { getSectionsByLevel, getLevelMeta, searchGrammar } from '@/data/grammar';
import { LevelHeader } from '@/components/grammar/LevelHeader';
import { GrammarSection } from '@/components/grammar/GrammarSection';
import { Sidebar } from '@/components/layout/Sidebar';
import { useSearch } from '@/context/SearchContext';
import { urlToLevel } from '@/types';
import type { Level } from '@/data/grammar';

const VALID_URL_LEVELS = ['n5', 'n4', 'n3'] as const;

export const Route = createFileRoute('/grammar/$level')({
  component: GrammarPage,
});

function GrammarPage() {
  const { level: urlLevel } = Route.useParams();
  const { searchQuery } = useSearch();

  const safeUrlLevel = (VALID_URL_LEVELS as readonly string[]).includes(urlLevel) ? urlLevel : 'n5';
  const level: Level = urlToLevel(safeUrlLevel);
  const meta = getLevelMeta(level);
  const sections = useMemo(() => getSectionsByLevel(level), [level]);

  const [activeSection, setActiveSection] = useState<string>(sections[0]?.id ?? '');
  const badgeVariant = level === 'N5' ? 'green' : level === 'N4' ? 'blue' : 'red';

  const handleSectionClick = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(sectionId);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0 }
    );

    sections.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [level, sections]);

  // Scroll to anchor on initial mount if hash is present
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const tryScroll = (attempts = 0) => {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('ring-2', 'ring-purple-500');
        setTimeout(() => el.classList.remove('ring-2', 'ring-purple-500'), 1500);
      } else if (attempts < 10) {
        setTimeout(() => tryScroll(attempts + 1), 100);
      }
    };
    tryScroll();
  }, [level]);

  const filteredSections = searchQuery
    ? sections.filter(s =>
        searchGrammar(searchQuery, level).some(item => item.section_id === s.id)
      )
    : sections;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex gap-8">
        <Sidebar
          sections={sections}
          activeSection={activeSection}
          onSectionClick={handleSectionClick}
          color={meta.color}
        />

        <div className="flex-1 min-w-0">
          <LevelHeader
            level={level}
            label={meta.label}
            badge={meta.badge}
            color={meta.color}
            desc={meta.desc}
          />

          {filteredSections.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <p className="text-4xl mb-3">🔍</p>
              <p>Không tìm thấy kết quả cho "{searchQuery}"</p>
            </div>
          ) : (
            filteredSections.map((section, i) => (
              <GrammarSection
                key={section.id}
                section={section}
                color={meta.color}
                levelBadgeVariant={badgeVariant as 'green' | 'blue' | 'red'}
                searchQuery={searchQuery}
                defaultOpen={i < 2 || !!searchQuery}
              />
            ))
          )}
        </div>
      </div>
    </main>
  );
}
