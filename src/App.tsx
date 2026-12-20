import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useThemeStore } from './store/themeStore';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Skill from './components/Skill';
import ProjectSection, { fallbackProjects } from './components/ProjectSection';
import Contact from './components/Contact';
import type { EditableSection } from './components/admin/SectionEditorModal';
import { initialAuthState, observePortfolioAuth } from './lib/portfolioAuth';
import { supabase } from './lib/supabase';
import { isRealProfilePath } from './lib/portfolioVariant';
import { fetchHiddenBundledProjectIds, fetchPublishedProjects } from './lib/portfolioApi';
import { mergePublicPortfolioProjects } from './lib/projectCollection';
import { portfolioErrorMessage } from './lib/portfolioErrors';
import type { PortfolioProject } from './types/portfolio';

const SectionEditorModal = lazy(() => import('./components/admin/SectionEditorModal'));
const AdminLogin = lazy(() => import('./components/admin/AdminLogin'));
const AdminAccess = lazy(() => import('./components/admin/AdminAccess'));

function App() {
  const { theme } = useThemeStore();
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [isAdminView, setIsAdminView] = useState(() => sessionStorage.getItem('portfolio-admin-view') !== 'false');
  const [editingSection, setEditingSection] = useState<EditableSection | null>(null);
  const [contentRevision, setContentRevision] = useState(0);
  const [projectRevision, setProjectRevision] = useState(0);
  const [publicProjects, setPublicProjects] = useState(() => supabase ? [] : fallbackProjects);
  const [publicProjectsError, setPublicProjectsError] = useState('');
  const [auth, setAuth] = useState(initialAuthState);
  const authController = useRef<ReturnType<typeof observePortfolioAuth> | null>(null);
  const [signOutError, setSignOutError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const isAdmin = auth.phase === 'admin';
  const canEdit = isAdmin && isAdminView;
  const useRealProfile = isRealProfilePath(window.location.pathname);

  const refreshPublicProjects = () => setProjectRevision((value) => value + 1);
  const projectSaved = (project: PortfolioProject) => {
    setPublicProjects((current) => {
      if (project.isPublished === false) return current.filter((item) => item.id !== project.id);
      const [saved] = mergePublicPortfolioProjects(fallbackProjects.filter((item) => item.id === project.id), [project], []);
      return current.some((item) => item.id === project.id)
        ? current.map((item) => item.id === project.id ? saved : item)
        : [...current, saved];
    });
    refreshPublicProjects();
  };

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void Promise.allSettled([fetchPublishedProjects(), fetchHiddenBundledProjectIds()]).then(([published, hidden]) => {
      if (!active) return;
      setPublicProjects(mergePublicPortfolioProjects(
        hidden.status === 'fulfilled' ? fallbackProjects : [],
        published.status === 'fulfilled' ? published.value : [],
        hidden.status === 'fulfilled' ? hidden.value : [],
      ));
      const failure = [published, hidden].find((result) => result.status === 'rejected');
      setPublicProjectsError(failure ? portfolioErrorMessage(failure.reason, '공개 프로젝트를 모두 불러오지 못했습니다.') : '');
    });
    return () => { active = false; };
  }, [projectRevision]);

  const handleSignOut = async () => {
    if (!supabase) return;
    setSigningOut(true);
    setSignOutError('');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setIsAdminView(false);
      setIsAdminLoginOpen(true);
    } catch {
      setSignOutError('로그아웃하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.');
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (!supabase) {
      setAuth({ session: null, phase: 'signed-out', message: '' });
      return;
    }
    const controller = observePortfolioAuth(supabase, setAuth);
    authController.current = controller;
    return () => controller.dispose();
  }, []);

  useEffect(() => {
    if (auth.phase === 'signed-out') setIsAdminView(false);
    if (auth.phase === 'admin' && sessionStorage.getItem('portfolio-open-admin') === 'true') {
      sessionStorage.removeItem('portfolio-open-admin');
      // Show editing controls on the portfolio after Google sign-in.
      setIsAdminView(true);
      setIsAdminLoginOpen(false);
    }
  }, [auth.phase]);

  useEffect(() => {
    sessionStorage.setItem('portfolio-admin-view', String(isAdminView));
  }, [isAdminView]);

  return (
    <div className="w-full min-h-screen bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <a href="#main-content" className="sr-only z-[100] rounded-lg bg-gray-950 px-5 py-3 font-bold text-white focus:fixed focus:left-4 focus:top-4 focus:not-sr-only">
        본문 바로가기
      </a>
      <Header
        isAdmin={isAdmin}
        onOpenAdmin={() => {
          setIsAdminView(true);
        }}
      />
      <main id="main-content" tabIndex={-1} className="pt-20 focus:outline-none">
        {canEdit && <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl bg-cyan-50 px-6 py-3 text-sm text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200"><span>관리자 모드 · 연필로 수정하고 프로젝트를 길게 눌러 순서를 바꾸세요.</span><button onClick={() => setIsAdminView(false)} className="underline">방문자 화면 보기</button></div>}
        <Hero
          revision={contentRevision}
          useRealProfile={useRealProfile}
          projects={publicProjects}
          onEdit={canEdit ? () => setEditingSection('hero') : undefined}
        />
        <About revision={contentRevision} onEdit={canEdit ? () => setEditingSection('about') : undefined} />
        <Skill revision={contentRevision} projects={publicProjects} onEdit={canEdit ? () => setEditingSection('skills') : undefined} />
        <ProjectSection isAdmin={canEdit} publicProjects={publicProjects} publicProjectsError={publicProjectsError} onRetryPublicProjects={refreshPublicProjects} onProjectSaved={projectSaved} />
        <Contact
          revision={contentRevision}
          onEdit={canEdit ? () => setEditingSection('contact') : undefined}
          isAuthenticated={Boolean(auth.session)}
          onOpenAdmin={() => setIsAdminLoginOpen(true)}
        />
      </main>
      <Suspense fallback={null}>
        {canEdit && editingSection && <SectionEditorModal section={editingSection} onClose={() => setEditingSection(null)} onSaved={() => { setEditingSection(null); setContentRevision((value) => value + 1); }} />}
        {isAdminLoginOpen && (auth.phase === 'signed-out'
          ? <AdminLogin onClose={() => setIsAdminLoginOpen(false)} />
          : <AdminAccess
              auth={auth}
              onClose={() => setIsAdminLoginOpen(false)}
              onRetry={() => authController.current?.retry()}
              onOpenAdmin={() => { setIsAdminLoginOpen(false); setIsAdminView(true); }}
              onSignOut={handleSignOut}
              signOutError={signOutError}
              signingOut={signingOut}
            />)}
      </Suspense>
    </div>
  );
}

export default App;
