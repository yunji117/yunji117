import EditButton from './admin/EditButton';
import { useProjectDrag } from './admin/useProjectDrag';
import { sortProjects, moveProject } from '../lib/projectOrder';
import { portfolioErrorMessage } from '../lib/portfolioErrors';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { X, ExternalLink, Github, GripVertical, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { fetchAdminProjects, fetchProjectCategories, defaultCategories, fetchProjectOrder, saveProjectOrder } from '../lib/portfolioApi';
import type { PortfolioProject, ProjectCaseStudy, ProjectCategory, ProjectFilter } from '../types/portfolio';
import ProgressiveImage from './ProgressiveImage';
import ProjectLineChart from './ProjectLineChart';
import { useLanguageStore } from '../store/languageStore';
import { mergePortfolioProjects } from '../lib/projectCollection';
import { getImageSwipeAction, moveImageViewer } from '../lib/imageViewer';

const ProjectEditorModal = lazy(() => import('./admin/ProjectEditorModal'));

// 이미지 경로 helper
const getImagePath = (imageName: string) => {
  return new URL(`../assets/img/${imageName}`, import.meta.url).href;
};

const externalCoverThumbnail = getImagePath('thumb-external-cover.webp');

// 공개 Supabase 원본 URL은 그대로 보존하고 카드에서만 경량 썸네일을 사용합니다.
// eslint-disable-next-line react-refresh/only-export-components
export const getProjectThumbnail = (project: PortfolioProject) => {
  if (project.thumbnailUrl) return project.thumbnailUrl;
  if (project.image.includes('1790564461692------2026-09-28-120052.png')) {
    return externalCoverThumbnail;
  }
  return project.image;
};

const cuckooBidetDetailImage = getImagePath("Dogi Nojeul Jadong Bangsu Bide.png");
const designGalleryImages = [
  cuckooBidetDetailImage,
  getImagePath("JerokeuBogangmokAnnae.png"),
  getImagePath("SeolchiJeonHwaginSahang.png"),
  getImagePath("Turbo747RenewalAnnae.png"),
  getImagePath("HyundaiQumingFilterBaesongAnnae.png"),
  getImagePath("TioramMiniRenewalAnnae.png"),
  getImagePath("JeondongDamperAnnae.png"),
  getImagePath("HubenMuseonYuseonRimokeonAnnae.png"),
  getImagePath("HubenWJwauGubunAnnae.png"),
  getImagePath("HubenAJwauGubun.png"),
  getImagePath("TioramXSmartSmartThingsAnnae.png"),
];


const defaultCategoryMeta: Record<ProjectCategory, { label: string; tabLabel: string; badgeClass: string }> = {
  personal: {
    label: '개인 프로젝트',
    tabLabel: 'Personal',
    badgeClass: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
  },
  team: {
    label: '팀 프로젝트',
    tabLabel: 'Team',
    badgeClass: 'bg-purple-500/20 text-purple-600 dark:text-purple-400',
  },
  design: {
    label: '디자인 작업',
    tabLabel: 'Design',
    badgeClass: 'bg-amber-500/20 text-amber-700 dark:text-amber-300',
  },
};

const projectCardEnglish: Record<string, { title: string; shortDesc: string }> = {
  '1': { title: 'Today I Wrote', shortDesc: 'A CRUD-based writing web service' },
  '2': { title: 'League of Legends Ban/Pick', shortDesc: 'A web app that recreates the champion ban-and-pick experience' },
  '3': { title: 'POOP TIME', shortDesc: 'A platform for making short breaks more meaningful' },
  '4': { title: 'Motoshoot', shortDesc: 'A virtual stock-investment platform designed for beginners' },
  '5': { title: 'DayTime', shortDesc: 'An all-in-one tool for date and time calculations' },
  '6': { title: 'Meal Picker', shortDesc: 'A simple web app that recommends what to eat' },
  '7': { title: 'Runner Game', shortDesc: 'A browser runner game built with real-time game logic' },
  '8': { title: 'Nonsan Real Estate Platform', shortDesc: 'A service for property discovery, details, favorites, and consultation requests' },
  '9': { title: 'Real Estate Brokerage Fee Calculator', shortDesc: 'A practical calculator based on Korean brokerage-fee rules' },
  '10': { title: 'E-commerce Product Detail Page Design', shortDesc: 'Sales-focused page design for 126 products using AI and Figma' },
  '11': { title: 'Typing in Sheets', shortDesc: 'A Korean typing game inspired by a familiar spreadsheet interface' },
};

// eslint-disable-next-line react-refresh/only-export-components
export const getProjectCardText = (project: PortfolioProject, language: 'ko' | 'en') => {
  const englishCopy = language === 'en' ? projectCardEnglish[project.id] : undefined;
  const bundled = englishCopy && fallbackProjects.find((item) => item.id === project.id);
  return {
    title: englishCopy && bundled?.title === project.title ? englishCopy.title : project.title,
    shortDesc: englishCopy && bundled?.shortDesc === project.shortDesc ? englishCopy.shortDesc : project.shortDesc,
  };
};

const projectDetailEnglish: Record<string, { description: string; overview: string; goal: string }> = {
  '1': { description: 'A personal writing service where I implemented the full CRUD flow.', overview: 'This was my first project implementing create, read, update, and delete operations in a complete web experience.', goal: 'Learn the fundamentals of web development by building the CRUD flow directly.' },
  '2': { description: 'A team web app that simulates the League of Legends champion ban-and-pick process.', overview: 'Users can practice strategic bans and picks in an environment modeled after the game’s pre-match flow.', goal: 'Create an interactive platform where users can practice champion selection strategies.' },
  '3': { description: 'A team platform with quizzes, community features, and short-form content.', overview: 'POOP TIME helps users make short breaks more enjoyable through accessible content and community features.', goal: 'Build a service-like platform with authentication, CRUD, email verification, and collaborative development.' },
  '4': { description: 'A virtual investment platform for users who are new to stock trading.', overview: 'Motoshoot recreates key parts of a stock-trading experience so beginners can practice without financial risk.', goal: 'Build an approachable investment-learning service while strengthening team leadership and collaboration.' },
  '5': { description: 'A personal web tool for date differences, time calculations, age, and D-day features.', overview: 'DayTime combines several date and time utilities in one intuitive interface.', goal: 'Make complex date and time calculations easy to use through clear UX and practical functionality.' },
  '6': { description: 'A meal recommendation app designed to reduce the everyday decision of what to eat.', overview: 'Meal Picker offers category filters, preference-based options, and fully random recommendations.', goal: 'Create a fast and playful recommendation experience that is simple enough to use every day.' },
  '7': { description: 'A browser-based runner game with real-time animation and scoring.', overview: 'The project implements a game loop, collision detection, score tracking, and difficulty control on the web.', goal: 'Strengthen real-time UI and Canvas animation skills by designing the core game logic directly.' },
  '8': { description: 'A service-oriented real estate platform for property search, details, favorites, and consultation requests.', overview: 'The platform connects property discovery, detailed information, recently viewed and favorite listings, consultation requests, and admin management in one operational flow.', goal: 'Build a service close to real-world operation for both users searching for properties and administrators managing listings.' },
  '9': { description: 'A personal service that estimates brokerage fees using Korean real estate transaction rules.', overview: 'The calculator handles purchase, jeonse, and monthly-rent conditions while explaining rates, VAT references, and negotiation points.', goal: 'Provide immediate, understandable fee estimates while also considering search discovery and service operations.' },
  '10': { description: 'Planning and design work for Cuckoo, Himpel, and Haatz e-commerce product pages.', overview: 'I created 126 product detail pages and supporting information graphics, organizing product strengths into clear visual purchase journeys.', goal: 'Design practical sales pages that move users naturally from product understanding to purchase action.' },
  '11': { description: 'A personal Korean typing game built inside a spreadsheet-inspired interface.', overview: 'Users type words appearing across cells while tracking score, combo, WPM, accuracy, and remaining time.', goal: 'Combine a familiar productivity interface with a focused typing game that feels playful and complete.' },
};

// Shared with Hero so featured cards use the same project records and detail content.
// eslint-disable-next-line react-refresh/only-export-components
export const fallbackProjects: PortfolioProject[] = [
  {
    id: '1',
    title: '오늘 하루',
    shortDesc: 'CRUD를 활용한 글쓰기 웹 서비스',
    description: '간단한 글쓰기를 할 수 있는 웹 서비스로 CRUD 기능을 직접 구현한 개인 프로젝트',
    image: getImagePath("FirstWrite.svg"),
    category: 'team',
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Express', 'GitHub'],
    overview: '간단한 글쓰기를 할 수 있는 웹 서비스입니다. CRUD 기능을 처음으로 직접 구현해본 프로젝트입니다.',
    goal: 'CRUD 기능(글 작성, 보기, 수정, 삭제)을 직접 구현하여 웹 개발의 기본을 습득',
    difficulties: [
      'CRUD를 처음 다뤄봐서 데이터 저장/수정/삭제 로직이 헷갈렸습니다.',
      '예제 코드와 문서 참고, 팀원들과 함께 코드 리뷰하며 해결했습니다.'
    ],
    outputs: [
      getImagePath("FirstWrite.svg"),
      getImagePath("modal.svg"),
      getImagePath("write.png"),
      getImagePath("Writing.svg"),
      getImagePath("writingcut.png"),
    ],
    challengeImages: [
      getImagePath("Create.svg"),
      getImagePath("Update.svg"),
      getImagePath("Delete.svg"),
    ],
  },
  {
    id: '2',
    title: '리그오브레전드 벤픽',
    shortDesc: '게임 벤픽 과정을 실제처럼 체험할 수 있는 모의 벤픽 웹앱',
    description: '리그오브레전드의 챔피언 선택 과정을 실제처럼 체험할 수 있는 모의 벤픽 웹앱',
    image: getImagePath("banpick.png"),
    thumbnailUrl: getImagePath("thumb-banpick.webp"),
    category: 'team',
    stack: ['React', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'SQLite3', 'Figma'],
    overview:
      '리그오브레전드(LoL)의 게임 시작 전 진행되는 "벤픽" 과정을 시뮬레이션할 수 있는 웹 서비스입니다. 실전과 유사한 환경에서 전략적으로 챔피언을 밴/픽할 수 있습니다.',
    goal: '사용자가 실제 게임과 동일한 방식으로 챔피언을 밴 및 픽하며, 전략을 연습할 수 있는 인터랙티브한 플랫폼 구축',
    difficulties: [
      'Figma를 처음 사용하면서 단축키와 UI 기능에 익숙하지 않아 디자인 협업에 초반 어려움이 있었습니다.',
      '검색과 동료 피드백을 통해 Figma 기능과 워크플로우를 빠르게 습득하고 해결했습니다.',
    ],
    outputs: [getImagePath("banpick.png")],
  },
  {
    id: '3',
    title: '풉타임 (POOP TIME)',
    shortDesc: '짧은 시간에 의미있는 시간을 보내는 웹 플랫폼',
    description: '퀴즈, 커뮤니티 등 다양한 콘텐츠로 짧은 시간을 알차게 보낼 수 있는 웹 플랫폼',
    image: getImagePath("Pooptime.svg"),
    thumbnailUrl: getImagePath("thumb-pooptime.webp"),
    category: 'team',
    stack: ['React', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MySQL', 'TypeScript'],
    overview:
      '풉타임은 사용자가 퀴즈, 커뮤니티 등 다양한 콘텐츠를 즐기며, 짧은 시간에도 알차게 놀 수 있는 웹 서비스입니다.',
    goal: '누구나 쉽게 접근하고 재미있게 소통할 수 있는 짧은 시간용 웹 콘텐츠 플랫폼을 구축하고, 실제 서비스처럼 CRUD, 회원가입, 로그인, 커뮤니티 등 다양한 실무 기능을 직접 구현',
    difficulties: [
      '팀원들과 Git 협업 과정에서 브랜치 충돌, PR, 코드 리뷰 등 실무 환경의 협업 방식에 처음 적응하며 어려움이 있었습니다.',
      '이를 해결하기 위해 작업별로 이슈를 생성하고, 각자 별도 브랜치에서 개발한 후 PR과 코드 리뷰를 통해 코드 품질을 높였습니다.',
      '회원가입 기능 구현 시 이메일 인증을 처음 시도하면서 인증 로직에 대한 이해가 부족했습니다.',
      'Nodemailer와 SMTP를 활용해 기능을 완성하며 실무 경험을 쌓았습니다.',
    ],
    outputs: [
      getImagePath("pooptime.png"),
      getImagePath("Pooptime.svg"),
    ],
  },
  {
    id: '4',
    title: '모투슛 (Motoshoot)',
    shortDesc: '주식 초보자도 쉽게 가상 투자 경험을 쌓을 수 있는 모의투자 웹앱',
    description: '실제 주식 시장과 유사한 환경에서 가상으로 주식 매매를 연습할 수 있는 모의투자 웹 플랫폼',
    image: getImagePath("Motoshoot.svg"),
    thumbnailUrl: getImagePath("thumb-motoshoot.webp"),
    category: 'team',
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'NestJS', 'PostgreSQL', 'Supabase', 'Docker'],
    overview:
      '"모투슛"은 초보 투자자들이 실제 주식 시장과 유사한 환경에서 가상으로 주식 매매를 연습할 수 있는 모의투자 웹 플랫폼입니다.',
    goal: '투자 경험이 없는 사용자도 쉽고 재미있게 주식 거래의 기본을 익힐 수 있는 웹 서비스를 개발하고, 팀장으로서 프로젝트 리딩과 협업 역량 강화',
    difficulties: [
      '팀장 역할로서 프로젝트 전체 기획과 일정 관리를 맡으며 팀원들과의 원활한 커뮤니케이션에 신경 썼습니다.',
      '처음에는 한국투자증권 Open API를 사용하려 했으나, 필요한 종목/회사 정보가 부족해 공공데이터포털의 API로 빠르게 방향을 전환했습니다.',
      'API 데이터를 설계된 UI 구조에 정확히 맵핑하는 과정에서 데이터 구조, 상태관리 등에 많은 시행착오가 있었습니다.',
      '페어프로그래밍 및 코드리뷰를 통해 문제를 해결했습니다.',
    ],
    outputs: [getImagePath("Motoshoot.svg")],
  },
  {
    id: '5',
    title: 'DayTime',
    shortDesc: '날짜 계산 및 시간 관련 기능을 제공하는 올인원 웹 도구',
    description: '날짜 계산, 시간 차이, 나이 계산, D-day 등 다양한 시간/날짜 관련 기능을 제공하는 개인 웹 프로젝트',
    image: getImagePath("DayTime.svg"), 
    category: 'personal',
    stack: ['React', 'Vite', 'TypeScript', 'Tailwind CSS', 'dayjs', 'Git', 'GitHub', 'VS Code', 'Figma', 'Actions'],
    overview: 'DayTime은 날짜 계산, 시간 차이, 나이 계산, D-day 등 다양한 시간/날짜 관련 기능을 제공하는 개인 웹 프로젝트입니다. 복잡한 날짜 계산을 누구나 간편하게 사용할 수 있도록 직관적인 UI와 실용적인 기능에 집중했습니다.',
    goal: '누구나 손쉽게 날짜 및 시간 관련 계산을 할 수 있는 올인원 웹 도구를 만드는 것. 사용자 중심의 UX와 직관적 디자인을 목표로, 직접 UI/UX 설계와 프론트엔드 구현을 모두 담당했습니다.',
    difficulties: [
      '여러 날짜 계산 로직(윤년,월/일 계산 등)을 처음 설계하는 게 어려웠다.',
      'GPT와 검색, dayjs 활용으로 로직을 완성했다.',
      '나이와 띠(간지) 계산이 처음엔 맞지 않았다.',
      'Copilot 추천 코드와 배열, 기준일 적용으로 문제를 해결했다.',
    ],
    outputs: [
      getImagePath("firstDayTime.svg"),
      getImagePath("ingDayTime.svg"),
      getImagePath("DayTimeQR.svg"),
    ],
    challengeImages: [
      getImagePath("Dayjscode.svg"),
      getImagePath("Elcode.svg"),
    ],
    caseStudy: {
      projectType: '개인 프로젝트',
      role: '기획 · UI/UX · 프론트엔드 · 배포',
      deploymentStatus: '실제 운영 중',
      keyOutcome: '복잡한 날짜와 시간 계산 기능을 하나의 사용하기 쉬운 웹 도구로 구현',
      responsibilities: ['서비스 기획과 화면 구조 설계', '날짜·시간 계산 로직 구현', '반응형 UI 개발과 배포'],
      features: ['날짜 차이 계산', '시간 계산', '나이와 띠 계산', 'D-day 기능'],
      decisions: ['dayjs를 활용해 날짜 계산 기준을 일관되게 관리', '기능별 화면을 직관적으로 구분해 계산 과정의 복잡도를 낮춤'],
      results: ['여러 날짜·시간 도구를 하나의 서비스로 완성', '모바일과 PC에서 사용할 수 있는 반응형 인터페이스 구현', '실제 도메인에 배포해 운영'],
      retrospective: '복잡한 계산일수록 결과뿐 아니라 입력 방식과 설명이 중요하다는 점을 배웠습니다. 앞으로는 계산 로직 테스트와 접근성을 더 강화할 계획입니다.',
    },
    link: 'https://getdaytimes.com',
  },
  {
    id: '6',
    title: 'Meal Picker',
    shortDesc: '식사 메뉴 추천 웹앱',
    description: '매일 반복되는 메뉴 고민을 덜어주는 식사 메뉴 추천 웹앱입니다.',
    image: getImagePath("Mealpicker.svg"), 
    category: 'personal',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Git', 'GitHub', 'VS Code', 'Figma', 'framer-motion', 'react-custom-roulette', 'Vercel'],
    overview: 'Meal Picker는 매일 반복되는 메뉴 고민을 덜어주는 식사 메뉴 추천 웹앱입니다. 한식, 중식, 양식 등 다양한 카테고리와 사용자 취향에 맞춘 필터링, 완전히 랜덤 추천 등 여러 방식으로 메뉴를 제안하여 일상 속 작은 결정을 쉽게 만들어 줍니다.',
    goal: '간편한 UI와 빠른 반응 속도를 바탕으로, 누구나 재미있게 식사 메뉴를 추천받을 수 있는 서비스를 구현하는 것. 사용자 중심의 UX 설계와 기능 단순화를 통해, 실제로 매일 쓸 수 있는 앱을 만드는 것을 목표로 했습니다.',
    difficulties: [
      '룰렛 UI를 처음 구현하다 보니, 기능 설계와 랜덤 동작 구현에서 많은 고민이 있었다.',
      'react-custom-roulette 라이브러리를 활용해 구현을 빠르게 진행했다.',
      '룰렛 내부에 텍스트가 많아지면 글씨가 깨지거나 레이아웃이 무너지는 문제가 있었다.',
      'VSCode에 내장된 Copilot에 여러 번 물어보며, 추천 코드를 참고하고 CSS 속성(writing-mode, transform 등)을 조합해가며 문제를 해결했다.',
    ],
    outputs: [
      getImagePath("Mealpicker.svg"),
      getImagePath("Mealpickerinsert.svg"),
      getImagePath("MealpickerQRcode.svg"),
    ],
    challengeImages: [
      getImagePath("react-custom-roulettecode.svg"),
    ],
    link: 'https://whatlunch.getdaytimes.com/lunch',
  },
  {
    id: '7',
    title: 'Runner Game',
    shortDesc: '장애물을 피하며 달리는 2D 러너 게임 웹앱',
    description: '키보드 또는 터치 조작으로 캐릭터를 움직이며 장애물을 피하고 점수를 쌓는 2D 러너 게임 웹앱입니다.',
    image: getImagePath("Runnergame.svg"), 
    thumbnailUrl: getImagePath("thumb-runner-game.webp"),
    category: 'personal',
    stack: ['React', 'TypeScript', 'Vite', 'Canvas API', 'Git', 'GitHub', 'VS Code', 'Figma', 'AWS'],
    overview: 'Runner Game은 사용자가 키보드(또는 터치)로 캐릭터를 조작하여 장애물을 피하며 최대한 멀리 달리는 간단한 2D 러너 게임입니다. 실시간 게임 로직과 Canvas API 기반 애니메이션을 React 환경에서 직접 구현하며, 웹 프론트엔드에서 인터랙티브한 콘텐츠 제작 경험을 쌓았습니다.',
    goal: '간단한 규칙과 조작만으로도 누구나 즐길 수 있는 러너 게임을 웹에서 구현. 게임 루프, 충돌 판정, 점수 집계, 난이도 조절 등 핵심 게임 로직을 스스로 설계하여, 실시간 UI 업데이트 및 Canvas 기반 애니메이션 처리 능력을 키우는 것을 목표로 했습니다.',
    difficulties: [ 
      '2D 게임 그래픽 및 애니메이션을 직접 구현하는 데 어려움이 있었습니다.',
      '인터넷 검색과 GPT를 통해 PIXI.js를 알게 되었고, 이를 활용해 2D 게임을 성공적으로 구현했습니다.',
      '캐릭터가 달린 시간을 초 단위로 기록하고 싶었으나, 기본적으로 ms 단위로 기록되어 원하는 대로 동작하지 않았습니다.',
      'ms 누적용 변수를 만들어, 1초(1000ms)마다 score를 1씩 증가시키는 방식으로 개선했습니다.',
      '장애물 등장 타이밍을 점프 가능한 간격으로 랜덤하게 제어하는 부분이 어려웠습니다.',
      '이미지와 위치를 랜덤으로 지정하고, 장애물 배열과 상태를 관리하여 Pixi 무대에 동적으로 추가하는 로직으로 해결했습니다.',
    ],
    
    outputs: [
      getImagePath("Runnergame.svg"),
      getImagePath("RunnerFirst.svg"),
      getImagePath("running.svg"),
    ],
    challengeImages: [
      getImagePath("UsepixiJS.svg"),
      getImagePath("Mss.svg"),
      getImagePath("Obj.svg"),
    ],
  },
  {
    id: '8',
    title: '부동산 매물 플랫폼',
    shortDesc: '논산 지역 중심의 부동산 매물 조회 및 상담 웹서비스',
    description: '논산 지역을 중심으로 원룸, 투룸, 아파트, 빌라, 상가, 토지 등 다양한 매물을 탐색하고 상담 문의까지 연결할 수 있는 부동산 웹 플랫폼입니다.',
    image: getImagePath("01-home-page.svg"),
    thumbnailUrl: getImagePath("thumb-real-estate.webp"),
    category: 'personal',
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'Solapi', 'Git', 'GitHub', 'VS Code','Figma', 'aws', 'solapi'],
    overview: '논산 부동산 매물 플랫폼은 사용자가 다양한 부동산 매물을 조건별로 검색하고, 상세 정보를 확인한 뒤 바로 상담 문의까지 남길 수 있도록 만든 웹서비스입니다. 메인 매물 목록, 카테고리별 페이지, 상세 페이지, 최근 본 매물, 관심 매물, 관리자 등록/수정 기능까지 포함해 실제 운영을 고려한 흐름으로 구현했습니다.',
    goal: '부동산 중개 서비스에 필요한 매물 탐색, 상세 조회, 빠른 상담 연결, 관리자 중심의 매물 관리 기능을 하나의 웹서비스로 구현하는 것이 목표였습니다. 사용자는 원하는 조건의 매물을 쉽게 찾고, 관리자는 매물 정보와 커스텀 항목을 유연하게 운영할 수 있도록 구성해 실서비스에 가까운 구조를 만드는 데 집중했습니다.',
    difficulties: [
      '매물 종류와 거래 방식이 다양해지면서 목록 조회, 필터링, 상세 정보 구조를 일관되게 설계하는 과정이 쉽지 않았습니다.',
      '카테고리, 지역, 거래 유형, 가격 조건 등을 조합해 검색할 수 있도록 쿼리와 상태 구조를 분리해 관리하며 복잡도를 줄였습니다.',
      '초기 로딩 속도와 사용자 경험을 함께 챙기기 위해 서버 측 데이터 조회와 클라이언트 상호작용의 역할을 구분할 필요가 있었습니다.',
      'Next.js App Router 환경에서 서버 데이터 패칭과 클라이언트 컴포넌트를 분리하고, 일부 영역은 지연 로딩 방식으로 구성해 화면 응답성을 개선했습니다.',
      '실제 운영 환경에서는 매물 기본 정보 외에도 추가 입력 항목이 계속 바뀔 수 있어 관리자 화면의 확장성이 중요했습니다.',
      'Supabase와 커스텀 필드 구조를 활용해 관리자 페이지에서 동적으로 항목을 추가·수정할 수 있도록 설계하여 운영 편의성을 높였습니다.',
      '사용자가 바로 상담으로 이어질 수 있도록 간단한 문의 흐름과 데이터 저장 기능을 안정적으로 연결하는 과정도 필요했습니다.',
      '문자 상담 폼, 개인정보 동의, 문의 저장 로직을 구현해 매물 탐색에서 상담 접수까지 자연스럽게 이어지도록 구성했습니다.',
    ],
    
    outputs: [
      getImagePath("02-admin-login-page.svg"),
      getImagePath("03-property-create-page.svg"),
      getImagePath("04-property-detail-page.svg"),
    ],
    challengeImages: [
      getImagePath("custom-transaction-type-merge.svg"),
      getImagePath("transaction-type-merge-and-sort.svg"),
      getImagePath("transaction-price-query-mapping.svg"),
    ],
    caseStudy: {
      projectType: '개인 프로젝트',
      role: '기획 · UI/UX · 프론트엔드 · 데이터 연동 · 관리자 기능',
      deploymentStatus: '서비스형 기능 구현 완료',
      keyOutcome: '매물 탐색부터 상세 조회와 상담 접수까지 전체 사용자 흐름 구현',
      responsibilities: ['서비스 기획과 사용자 흐름 설계', '매물 목록·상세·필터 UI 개발', 'Supabase 데이터 연동', '상담 접수와 관리자 매물 관리 기능 구현'],
      features: ['조건별 매물 검색과 필터링', '최근 본 매물과 관심 매물', '매물 상세 조회', '상담 문의 저장', '관리자 매물 등록·수정과 커스텀 항목 관리'],
      decisions: ['카테고리, 지역, 거래 유형, 가격 조건을 분리해 조합 가능한 필터 구조로 설계', 'Next.js 서버 데이터 조회와 클라이언트 인터랙션의 역할 분리', 'Supabase와 커스텀 필드 구조로 관리자 화면의 확장성 확보'],
      results: ['매물 검색부터 상세 조회와 상담 접수까지 하나의 흐름으로 구현', '관리자 페이지에서 매물과 추가 입력 항목을 관리할 수 있도록 구성', '최근 본 매물과 관심 매물로 탐색 편의성 향상', 'Supabase를 활용해 매물과 문의 데이터 관리', '실제 운영과 확장을 고려한 데이터 구조 설계'],
      retrospective: '검색 조건과 운영 데이터가 늘어날수록 초기 데이터 구조의 중요성이 커진다는 점을 배웠습니다. 다음 단계에서는 실제 사용자 데이터를 바탕으로 필터 사용성과 초기 로딩 성능을 검증하고 개선할 계획입니다.',
    },
  },
  {
    id: '9',
    title: '부동산 중개보수 계산기',
    shortDesc: '매매, 전세, 월세의 예상 중개 수수료와 VAT를 빠르게 계산해주는 운영형 웹앱',
    description: '한국 부동산 거래에서 자주 헷갈리는 중개보수 상한 요율을 기준으로 예상 수수료를 계산해주는 개인 프로젝트입니다.',
    image: getImagePath("brokerage-calculator.svg"),
    thumbnailUrl: getImagePath("thumb-brokerage-calculator.webp"),
    category: 'personal',
    stack: ['Next.js 16', 'React 19', 'TypeScript', 'CSS Modules', 'Next API Routes', 'next-sitemap', 'SEO', 'Resend'],
    overview: '부동산 중개보수 계산기는 한국 부동산 거래에서 사용자가 자주 헷갈리는 복비를 빠르게 확인할 수 있도록 만든 실용형 웹앱입니다. 단순 계산기에서 끝나지 않고, 부동산 유형과 거래 유형에 따라 법정 상한 요율을 적용하고, 협의 보수율과 VAT 안내, 문의 페이지, 개인정보처리방침, SEO 구조화 데이터까지 포함해 실제 공개 서비스 형태로 운영 중입니다.',
    goal: '사용자가 매매, 전세, 월세 조건만 입력하면 예상 중개 수수료와 참고 VAT를 즉시 확인할 수 있도록 만들고, 동시에 검색 유입과 운영 대응까지 고려한 실서비스 구조를 한 프로젝트 안에 구현하는 것이 목표였습니다.',
    difficulties: [
      '주택, 오피스텔, 주택 외 부동산은 유형과 거래 방식에 따라 법정 상한 요율과 계산 기준이 달라 단순 곱셈 계산기로는 처리하기 어려웠습니다.',
      '주택 매매·교환과 임대차 구간을 각각 분리하고, 일부 구간에 한도액까지 반영하는 구조로 계산 로직을 명확하게 설계했습니다.',
      '월세는 보증금과 월세를 그대로 더하는 방식이 아니라 환산보증금 규칙과 5천만원 미만 특례를 함께 반영해야 해서 사용자 혼란이 큰 영역이었습니다.',
      '월세 계산 시 보증금 + 월세 × 100을 기본으로 적용하고, 5천만원 미만 구간에서는 보증금 + 월세 × 70 특례까지 코드에 포함해 실제 현장 기준에 맞췄습니다.',
      '서비스 신뢰도를 높이려면 결과 숫자만 보여주는 것이 아니라 상한 요율인지, 실제 청구액인지, VAT가 참고치인지까지 해석 가이드를 제공해야 했습니다.',
      '결과 화면에 적용된 거래금액, 상한 요율, 한쪽 당 납부 기준, 협의 가능 여부, VAT 참고 안내를 함께 노출해 사용자가 계산 결과를 바로 이해할 수 있도록 구성했습니다.',
      '공개 서비스를 운영하려면 계산기 외에도 문의 대응, 정책 페이지, 메타 정보, 구조화 데이터 등 운영 요소가 필요했습니다.',
      '문의 폼과 메일 전송 API, 개인정보처리방침, WebApplication 및 FAQPage 구조화 데이터까지 포함해 실제 서비스 운영 흐름을 완성했습니다.',
    ],
    outputs: [
      getImagePath("brokerage-calculator.svg"),
      getImagePath("jeonse.svg"),
      getImagePath("contactus.svg"),
    ],
    challengeImages: [
      getImagePath("bclogic.svg")    
    ],
  },
  {
    id: '10',
    title: '커머스 상세페이지 디자인',
    shortDesc: 'AI와 Figma를 활용해 126개 제품의 판매 흐름을 설계한 상세페이지 디자인 작업',
    description: '쿠쿠, 힘펠, 하츠 제품 판매를 위한 상세페이지 기획 및 디자인 포트폴리오입니다.',
    image: cuckooBidetDetailImage,
    thumbnailUrl: getImagePath("thumb-commerce-design.webp"),
    thumbnailFit: 'cover',
    thumbnailPosition: 'center 6.5%',
    category: 'design',
    stack: ['Figma', 'AI 활용', '상세페이지 기획', '제품 USP 구성', '커머스 디자인', '카피라이팅', 'Smart Store', 'Coupang'],
    overview:
      '쿠쿠 비데, 환풍기 필터, 힘펠, 하츠 제품을 판매하기 위한 커머스 상세페이지 디자인 작업입니다. 힘펠 75개, 하츠 51개까지 총 126개의 제품 상세페이지를 제작했으며, 제품별 상세페이지 안에서도 설치 전 확인사항, 배송 안내, 리모컨 구분, 제품 비교 등 여러 보조 안내 이미지를 함께 구성했습니다. AI를 활용해 초기 가이드와 카피 방향을 빠르게 잡고, Figma에서 제품별 정보 구조와 시각 흐름을 직접 설계했습니다.',
    goal:
      '단순히 예쁜 화면을 만드는 것이 아니라, 사용자가 제품을 이해하고 구매까지 자연스럽게 이동할 수 있는 상세페이지를 설계하는 것이 목표였습니다. 제품별 핵심 장점, 문제 제기, 해결 메시지, 비교 포인트, CTA 흐름을 구성하고, 실제 스마트스토어와 쿠팡 판매 페이지에 적용 가능한 실무형 디자인 결과물을 만드는 데 집중했습니다.',
    difficulties: [
      '상세페이지 제작은 처음이었지만 AI로 페이지 구성 가이드와 카피 초안을 먼저 잡고, Figma에서 직접 편집하며 짧은 시간 안에 제작 흐름을 익혔습니다.',
      '제품 수가 많아질수록 같은 템플릿을 반복하는 것만으로는 설득력이 떨어질 수 있어, 제품별 USP와 사용 맥락이 드러나도록 섹션 흐름을 다르게 구성했습니다.',
      '126개의 제품 상세페이지를 제작하면서도 설치 안내, 배송 안내, 리모컨 구분, 제품 비교처럼 구매 전 문의를 줄일 수 있는 보조 상세 이미지까지 함께 설계했습니다.',
      '상세페이지가 길어질수록 사용자가 핵심 정보를 놓치기 쉬워서, 제목-근거-이미지-구매 행동으로 이어지는 리듬을 유지하려고 했습니다.',
      '사내 리뷰 과정에서 상세페이지의 완성도와 제작 속도에 대해 긍정적인 피드백을 받으며, 처음 맡은 디자인 업무도 빠르게 학습해 실무 산출물로 만들 수 있음을 확인했습니다.',
    ],
    outputs: designGalleryImages,
    fullPageImages: designGalleryImages,
    projectLinks: [
      {
        title: '쿠쿠 도기&노즐 자동살균 방수비데',
        description: '네이버 스마트스토어 상세페이지',
        url: 'https://smartstore.naver.com/wlsl890303/products/12706785617',
      },
      {
        title: '환풍기 에코필터+청소솔 세트',
        description: '힘펠 제로크, 하츠 호환 필터 상세페이지',
        url: 'https://smartstore.naver.com/mealux/products/13623518731',
      },
      {
        title: '힘펠 스마트스토어',
        description: '힘펠 제품 상세페이지 작업 채널',
        url: 'https://smartstore.naver.com/himpel',
      },
      {
        title: '하츠 스마트스토어',
        description: '하츠 제품 상세페이지 작업 채널',
        url: 'https://smartstore.naver.com/flwps',
      },
      {
        title: '힘펠 쿠팡 상세페이지',
        description: '쿠팡 판매 상세페이지',
        url: 'https://www.coupang.com/vp/products/9675019694?vendorItemId=95860227818',
      },
    ],
    caseStudy: {
      projectType: '실무 디자인',
      role: '제품 정보 분석 · 정보 구조 · 카피 방향 · 상세페이지 디자인',
      deploymentStatus: '스마트스토어·쿠팡 게시',
      keyOutcome: '126개 제품의 정보를 구매 설득 흐름으로 구조화해 실제 판매 페이지에 적용',
      responsibilities: ['제품별 USP와 사용자 질문 분석', '상세페이지 정보 구조와 시선 흐름 설계', '카피 방향 설정과 시각 디자인', '설치·배송·비교 안내 이미지 제작'],
      features: ['제품 핵심 장점 전달', '문제 제기와 해결 메시지', '제품 비교와 설치 안내', '구매 행동으로 이어지는 CTA 흐름'],
      decisions: ['제품별 사용 맥락에 따라 섹션 순서를 다르게 구성', '제목–근거–이미지–구매 행동의 반복 리듬으로 긴 페이지의 가독성 유지', 'AI로 초기 가이드와 카피 방향을 탐색한 뒤 Figma에서 최종 구조와 디자인 완성'],
      results: ['힘펠 75개와 하츠 51개, 총 126개 제품 상세페이지 제작', '설치·배송·리모컨 구분 등 구매 전 문의를 줄이는 보조 이미지 구성', '스마트스토어와 쿠팡 판매 페이지에 실제 게시', '사내 리뷰에서 완성도와 제작 속도에 대한 긍정적 피드백 확보'],
      retrospective: '많은 제품을 빠르게 제작하면서도 제품별 설득 포인트를 구분하는 것이 중요했습니다. 앞으로는 실제 구매 전환과 문의 데이터를 바탕으로 정보 구조의 효과를 더 구체적으로 검증하고 싶습니다.',
    },
  },
  {
    id: '11',
    title: 'Typing in Sheets',
    shortDesc: '스프레드시트 화면에서 한글 단어를 입력하는 타자 연습 웹앱',
    description: 'Google Sheets처럼 익숙한 화면 안에서 한글 단어를 입력하며 점수, 콤보, WPM, 정확도를 확인할 수 있는 개인 프로젝트입니다.',
    image: getImagePath("typing-in-sheets.svg"),
    category: 'personal',
    stack: ['React', 'Vite', 'JavaScript', 'CSS', 'localStorage', 'Vercel', 'lucide-react'],
    overview:
      'Typing in Sheets는 스프레드시트 화면을 타자 연습 게임으로 재해석한 개인 프로젝트입니다. 셀 곳곳에 나타나는 한글 단어를 하단 입력창에 정확히 입력하면 점수와 콤보가 올라가고, WPM과 정확도, 남은 시간을 함께 확인할 수 있습니다. 회사 업무와 병행하며 짬짬이 개발해 약 2일 정도 걸렸고, 현재는 Vercel 배포 링크로 먼저 공개한 뒤 추후 커스텀 도메인을 연결할 예정입니다.',
    goal:
      '업무 도구처럼 익숙한 스프레드시트 UI와 타자 게임을 결합해, 단순한 입력 연습도 재미있고 몰입감 있게 느껴지도록 만드는 것이 목표였습니다. 실제 스프레드시트처럼 보이는 메뉴, 툴바, 수식 입력줄, 셀 그리드, 시트 탭을 구성하고 그 안에 게임 시작, 난이도 선택, 시간 선택, 결과 확인, 기록 저장 흐름을 자연스럽게 녹였습니다.',
    difficulties: [
      '스프레드시트처럼 보이는 화면을 만들기 위해 상단 메뉴, 툴바, 수식 입력줄, 고정 행/열 헤더, 셀 선택 상태까지 작은 UI 요소를 촘촘하게 맞춰야 했습니다.',
      '셀에 랜덤 단어가 나타나고 사라지는 게임 흐름을 구현하면서 타이머, 단어 생성 간격, 난이도별 최대 단어 수, 점수 계산을 상태로 안정적으로 관리했습니다.',
      '한글 입력은 조합 중인 글자가 바로 판정되면 오답처럼 보일 수 있어, IME 조합 이벤트를 고려해 입력이 완성된 뒤 단어 매칭이 되도록 처리했습니다.',
      '결과 화면에서 완료 단어 수, 최고 콤보, WPM, 정확도를 보여주고, 최근 기록 저장과 CSV 다운로드까지 연결해 짧은 게임이어도 완성된 서비스처럼 느껴지게 했습니다.',
    ],
    outputs: [
      getImagePath("typing-in-sheets.svg"),
    ],
    link: 'https://typing-in-sheets.vercel.app',
  },
];

const businessWebsiteCaseStudy: ProjectCaseStudy = {
  projectType: '개인 프로젝트',
  role: 'UI 구현 · 반응형 레이아웃 · 인터랙션 개발',
  deploymentStatus: '웹사이트 구현 완료',
  keyOutcome: '재사용 가능한 섹션과 자연스러운 스크롤 경험을 갖춘 반응형 비즈니스 웹사이트 구현',
  responsibilities: ['서비스 웹사이트 구조와 사용자 흐름 분석', '재사용 가능한 섹션 컴포넌트 설계', '반응형 레이아웃과 스크롤 인터랙션 구현'],
  features: ['기업 및 서비스 소개 섹션', '반응형 레이아웃', 'GSAP·ScrollTrigger 기반 스크롤 인터랙션'],
  decisions: ['반복되는 화면을 섹션 컴포넌트로 분리해 재사용성 확보', '정보 전달을 방해하지 않는 범위에서 스크롤 모션 적용'],
  results: ['PC와 모바일에 대응하는 반응형 웹사이트 완성', '콘텐츠 전달부터 서비스 소개까지 이어지는 사용자 흐름 구현', 'GSAP와 ScrollTrigger로 자연스러운 스크롤 경험 구현'],
  retrospective: '비즈니스 웹사이트에서는 화려한 효과보다 정보의 우선순위와 탐색 흐름이 중요하다는 점을 배웠습니다. 이후에는 실제 사용자 행동 데이터를 바탕으로 섹션 순서와 전환 효과를 검증하고 싶습니다.',
};

const getCaseStudy = (project: PortfolioProject): ProjectCaseStudy | undefined => (
  project.title.toLowerCase() === 'business website'
    ? { ...businessWebsiteCaseStudy, ...project.caseStudy }
    : project.caseStudy
);

interface ProjectSectionProps {
  isAdmin: boolean;
  publicProjects: PortfolioProject[];
  publicProjectsError: string;
  onRetryPublicProjects: () => void;
  onProjectSaved: (project: PortfolioProject) => void;
}

const ProjectSection = ({ isAdmin, publicProjects, publicProjectsError, onRetryPublicProjects, onProjectSaved }: ProjectSectionProps) => {
  const { language } = useLanguageStore();
  const [editor, setEditor] = useState<PortfolioProject | 'new' | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [orderReady, setOrderReady] = useState(false);
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [categories, setCategories] = useState(defaultCategories);
  const categoryMeta = { ...defaultCategoryMeta };
  categories.forEach(({ value, label }) => {
    if (!categoryMeta[value]) categoryMeta[value] = { label, tabLabel: label, badgeClass: 'bg-blue-500/20 text-blue-600 dark:text-blue-400' };
  });
  const [databaseProjects, setDatabaseProjects] = useState<PortfolioProject[] | null>(null);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [viewerImages, setViewerImages] = useState<string[]>([]);
  const [viewerMessage, setViewerMessage] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProjectFilter>('all');
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const viewerTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const viewerSwipeHandledUntilRef = useRef(0);
  const modalRef = useRef<HTMLDivElement>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerCloseRef = useRef<HTMLButtonElement>(null);
  const viewerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const projectTriggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const viewerMessageTimerRef = useRef<number | null>(null);
  const { ref, inView } = useInView({
    // On mobile the single-column project list is much taller than the viewport.
    // A percentage threshold can therefore be impossible to reach and leave the
    // entire animated section at opacity: 0. Reveal it as soon as it enters.
    threshold: 0,
    rootMargin: '0px 0px -10% 0px',
    triggerOnce: true,
  });

  const isViewerOpen = selectedImage !== null;
  const shouldLockScroll = selectedProject !== null || isViewerOpen;
  useEffect(() => {
    if (!shouldLockScroll) return;
    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    return () => {
      body.style.overflow = previousOverflow;
    };
  }, [shouldLockScroll]);

  const closeImageViewer = useCallback(() => {
    setSelectedImage(null);
  }, []);

  const showViewerMessage = useCallback((message: string) => {
    if (viewerMessageTimerRef.current !== null) window.clearTimeout(viewerMessageTimerRef.current);
    setViewerMessage(message);
    viewerMessageTimerRef.current = window.setTimeout(() => {
      setViewerMessage('');
      viewerMessageTimerRef.current = null;
    }, 1400);
  }, []);

  const moveViewer = useCallback((direction: -1 | 1) => {
    if (!selectedImage) return;
    const result = moveImageViewer(viewerImages.length ? viewerImages : [selectedImage], selectedImage, direction);
    if (result.boundary) {
      showViewerMessage(result.boundary === 'first'
        ? (language === 'ko' ? '맨 처음 이미지입니다.' : 'This is the first image.')
        : (language === 'ko' ? '마지막 이미지입니다.' : 'This is the last image.'));
      return;
    }
    setViewerMessage('');
    setSelectedImage(result.image);
  }, [language, selectedImage, showViewerMessage, viewerImages]);

  useEffect(() => () => {
    if (viewerMessageTimerRef.current !== null) window.clearTimeout(viewerMessageTimerRef.current);
  }, []);

  useEffect(() => {
    const openProject = (event: Event) => {
      const project = (event as CustomEvent<PortfolioProject>).detail;
      if (project) {
        viewerTriggerRef.current = null;
        lastFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setSelectedProject(project);
      }
    };

    window.addEventListener('portfolio:open-project', openProject);
    return () => window.removeEventListener('portfolio:open-project', openProject);
  }, []);

  const selectedProjectId = selectedProject?.id;
  useEffect(() => {
    if (!selectedProjectId) return;
    const frame = window.requestAnimationFrame(() => {
      const focus = isViewerOpen ? viewerCloseRef.current : viewerTriggerRef.current ?? modalCloseRef.current;
      focus?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isViewerOpen, selectedProjectId]);

  useEffect(() => {
    if (!selectedProject) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isViewerOpen) {
          closeImageViewer();
        } else {
          setSelectedProject(null);
          window.requestAnimationFrame(() => lastFocusedRef.current?.focus());
        }
        return;
      }
      if (isViewerOpen && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        moveViewer(event.key === 'ArrowLeft' ? -1 : 1);
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = isViewerOpen ? viewerRef.current : modalRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) { event.preventDefault(); panel.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [closeImageViewer, isViewerOpen, moveViewer, selectedProject]);

  useEffect(() => {
    let isMounted = true;

    fetchProjectCategories().then((items) => { if (isMounted) setCategories(items); }).catch(console.warn);

    const loadProjects = async () => {
      setLoadError('');
      if (!isAdmin) {
        setDatabaseProjects(null);
        return;
      }

      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const nextProjects = await fetchAdminProjects();
          if (isMounted) {
            setDatabaseProjects(nextProjects);
            setLoadError('');
          }
          return;
        } catch (error) {
          if (attempt === 0) {
            await new Promise((resolve) => window.setTimeout(resolve, 600));
            if (!isMounted) return;
            continue;
          }
          if (isMounted) {
            setLoadError(portfolioErrorMessage(error, 'DB 프로젝트를 불러오지 못했습니다.'));
          }
        }
      }
    };

    void loadProjects();

    return () => {
      isMounted = false;
    };
  }, [isAdmin, reload]);

  useEffect(() => {
    if (isAdmin) setActiveCategory('all');
  }, [isAdmin]);

  useEffect(() => {
    let active = true;
    setOrderReady(false);
    fetchProjectOrder().then((ids) => {
      if (!active) return;
      setOrder(ids);
      setOrderError('');
      setOrderReady(true);
    }).catch((error) => {
      if (active && isAdmin) setOrderError(portfolioErrorMessage(error, '프로젝트 순서를 불러오지 못했습니다.'));
    });
    return () => { active = false; };
  }, [isAdmin, reload]);

  const canEditProjects = isAdmin && databaseProjects !== null && !loadError;
  const canReorder = canEditProjects && activeCategory === 'all' && orderReady && !orderSaving;
  const projects = isAdmin && databaseProjects ? mergePortfolioProjects(fallbackProjects, databaseProjects) : publicProjects;
  const visibleProjects = sortProjects(projects, order);
  const persistOrder = async (ids: string[]) => {
    const previous = order; setOrder(ids); setOrderSaving(true); setOrderError('');
    try { await saveProjectOrder(ids); }
    catch (error) { setOrder(previous); setOrderError(portfolioErrorMessage(error, '순서 저장에 실패해 원래 순서로 복구했습니다.')); }
    finally { setOrderSaving(false); }
  };
  const drag = useProjectDrag(visibleProjects.map((item) => item.id), canReorder, (ids) => void persistOrder(ids));
  const arrangedProjects = drag.preview ? sortProjects(visibleProjects, drag.preview) : visibleProjects;
  [...visibleProjects, ...(selectedProject ? [selectedProject] : [])].forEach(({ category }) => {
    if (!categoryMeta[category]) categoryMeta[category] = { label: category, tabLabel: category, badgeClass: 'bg-blue-500/20 text-blue-600 dark:text-blue-400' };
  });
  const projectFilters = ['all', ...Object.keys(categoryMeta)];
  const filteredProjects =
    activeCategory === 'all'
      ? arrangedProjects
      : arrangedProjects.filter((p) => p.category === activeCategory);
  const categoryLabel = (category: ProjectCategory) => {
    if (language === 'ko') return categoryMeta[category].label;
    if (category === 'personal') return 'Personal Project';
    if (category === 'team') return 'Team Project';
    if (category === 'design') return 'Design Work';
    return categoryMeta[category].label;
  };

  const openImageViewer = (trigger: HTMLButtonElement, image: string, images: string[] = [image]) => {
    viewerTriggerRef.current = trigger;
    setViewerImages(images.length ? images : [image]);
    setViewerMessage('');
    setSelectedImage(image);
  };

  const openProjectDetails = (project: PortfolioProject, trigger?: HTMLElement) => {
    viewerTriggerRef.current = null;
    lastFocusedRef.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : projectTriggerRefs.current.get(project.id) ?? null);
    setSelectedProject(project);
  };

  const closeProjectDetails = () => {
    viewerTriggerRef.current = null;
    setSelectedImage(null);
    setSelectedProject(null);
    window.requestAnimationFrame(() => lastFocusedRef.current?.focus());
  };

  const isFullPageImage = (project: PortfolioProject, image: string) => {
    return project.fullPageImages?.includes(image) ?? false;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8 },
    },
  };

  const projectCardVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.5 },
    },
    hover: {
      y: -8,
      transition: { duration: 0.3 },
    },
  };

  const modalVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.3 },
    },
    exit: {
      opacity: 0,
      scale: 0.95,
      transition: { duration: 0.2 },
    },
  };

  const handleModalTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleModalTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;

    const touch = event.changedTouches[0];
    const action = getImageSwipeAction(touchStartRef.current, { x: touch.clientX, y: touch.clientY }, window.innerWidth);

    touchStartRef.current = null;

    if (action === 'exit') closeProjectDetails();
  };

  const handleViewerTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) { viewerTouchStartRef.current = null; return; }
    const touch = event.changedTouches[0];
    viewerTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleViewerTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!viewerTouchStartRef.current) return;
    const touch = event.changedTouches[0];
    const action = getImageSwipeAction(viewerTouchStartRef.current, { x: touch.clientX, y: touch.clientY }, window.innerWidth);
    viewerTouchStartRef.current = null;
    if (action) viewerSwipeHandledUntilRef.current = Date.now() + 500;
    if (action === 'exit') {
      setSelectedImage(null);
      closeProjectDetails();
    } else if (action === 'previous') moveViewer(-1);
    else if (action === 'next') moveViewer(1);
  };

  const selectedCaseStudy = selectedProject ? getCaseStudy(selectedProject) : undefined;
  const selectedDisplayTitle = selectedProject && getProjectCardText(selectedProject, language).title;
  const bundledDetails = language === 'en' && selectedProject ? fallbackProjects.find((item) => item.id === selectedProject.id) : undefined;
  const selectedDetailText = (key: 'description' | 'overview' | 'goal') => {
    if (!selectedProject) return '';
    const value = selectedProject[key];
    return bundledDetails?.[key] === value ? projectDetailEnglish[selectedProject.id]?.[key] ?? value : value;
  };
  const caseStudySummary = selectedProject && selectedCaseStudy
    ? [
        [language === 'ko' ? '프로젝트 기간' : 'Period', selectedCaseStudy.period ?? (language === 'ko' ? '정보 업데이트 예정' : 'To be updated')],
        [language === 'ko' ? '프로젝트' : 'Project Type', selectedCaseStudy.projectType ?? categoryLabel(selectedProject.category)],
        [language === 'ko' ? '담당' : 'Role', selectedCaseStudy.role],
        [language === 'ko' ? '기여도' : 'Contribution', selectedCaseStudy.contribution],
        [language === 'ko' ? '배포 상태' : 'Status', selectedCaseStudy.deploymentStatus],
      ].filter((entry): entry is [string, string] => Boolean(entry[1]))
    : [];
  const challengePairs = selectedProject
    ? Array.from({ length: Math.ceil(selectedProject.difficulties.length / 2) }, (_, index) => ({
        challenge: selectedProject.difficulties[index * 2],
        solution: selectedProject.difficulties[index * 2 + 1],
      }))
    : [];
  const projectGalleryImages = selectedProject
    ? [...new Set([...(selectedProject.outputs ?? []), ...(selectedProject.detailImages ?? [])])]
    : [];

  return (
    <section id="projects" className="relative py-20 lg:py-32 px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          ref={ref}
          variants={containerVariants}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          className="space-y-12"
        >
          {/* 섹션 제목 */}
          <motion.div variants={itemVariants} className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900 dark:text-white">
              {language === 'ko' ? <>주요 <span className="text-gradient">프로젝트</span></> : <>Featured <span className="text-gradient">Projects</span></>}
            </h2>
            <div className="w-20 h-1 bg-gradient-to-r from-blue-500 to-cyan-500 mx-auto mb-8" />
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              {language === 'ko' ? '개발 프로젝트와 디자인 작업을 통해 실무에 가까운 경험을 쌓아왔습니다' : 'Development and design projects that demonstrate practical, real-world experience'}
            </p>
          </motion.div>

          {/* 필터 탭 */}
          <motion.div variants={itemVariants} className="flex justify-center gap-4 flex-wrap">
            {projectFilters.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveCategory(tab)}
                className={`px-6 py-2 rounded-full font-semibold transition-all duration-300 ${
                  activeCategory === tab
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/50'
                    : 'glass bg-white/85 text-gray-800 border border-slate-200/80 shadow-sm shadow-slate-200/60 hover:bg-white dark:bg-transparent dark:text-gray-300 dark:border-white/10 dark:shadow-none dark:hover:bg-white/10'
                }`}
              >
                {tab === 'all'
                  ? (language === 'ko' ? '전체 프로젝트' : 'All Projects')
                  : (language === 'ko' ? categoryMeta[tab].label : categoryMeta[tab].tabLabel)}
              </button>
            ))}
          </motion.div>

          {(isAdmin || publicProjectsError) && <div className="space-y-2 text-center text-sm text-gray-500">
            {isAdmin && <p>카드를 길게 누른 채 드래그하세요. 모바일에서는 카드의 이동 손잡이를 사용하세요. {activeCategory !== 'all' && '순서 변경은 All Projects에서 가능합니다.'}</p>}
            {orderSaving && <p role="status">순서 저장 중…</p>}
            {isAdmin && (orderError || loadError) && <p role="alert" className="text-red-500">{loadError || orderError} <button className="underline" onClick={() => setReload((value) => value + 1)}>다시 확인</button></p>}
            {publicProjectsError && <p role="alert" className="text-red-500">{publicProjectsError} <button className="underline" onClick={onRetryPublicProjects}>다시 확인</button></p>}
          </div>}
          {/* 프로젝트 그리드 */}
          <motion.div
            variants={containerVariants}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8"
          >
            <AnimatePresence>
              {filteredProjects.map((project) => {
                const { title: displayTitle, shortDesc: displayDescription } = getProjectCardText(project, language);
                return (
                <motion.div
                  key={project.id}
                  variants={projectCardVariants}
                  initial="hidden"
                  animate={inView ? 'visible' : 'hidden'}
                  whileHover={drag.dragged ? undefined : 'hover'}
                  data-project-id={project.id}
                  onPointerDown={(event) => drag.onPointerDown(event, project.id)}
                  onPointerMove={drag.onPointerMove}
                  onPointerUp={drag.onPointerUp}
                  onPointerLeave={drag.onPointerLeave}
                  onPointerCancel={drag.onPointerCancel}
                  onLostPointerCapture={drag.onPointerCancel}
                  onContextMenu={(event) => { if (isAdmin) event.preventDefault(); }}
                  style={{ outline: drag.dragged === project.id ? '3px solid #06b6d4' : undefined }}
                  className="relative glass rounded-2xl overflow-hidden bg-white/85 border border-slate-200/80 shadow-lg shadow-slate-200/60 hover:shadow-2xl dark:bg-transparent dark:border-white/10 dark:shadow-none dark:hover:shadow-cyan-500/30 transition-all duration-300"
                >
                  {canEditProjects && <>
                    <EditButton label={project.title} onClick={() => setEditor({ ...project, caseStudy: getCaseStudy(project) })} />
                    {project.isPublished === false && <span className="absolute bottom-3 right-3 z-10 rounded-full bg-slate-700 px-3 py-1 text-xs font-semibold text-white">비공개</span>}
                    {activeCategory === 'all' && <div className="absolute left-3 top-3 z-20 flex rounded-full bg-white/95 p-1 text-gray-700 shadow">
                      <button type="button" data-drag-handle aria-label={`${project.title} 길게 눌러 이동`} disabled={!canReorder} style={{ touchAction: 'none' }} className="cursor-grab rounded-full p-2 active:cursor-grabbing" onClick={(event) => event.stopPropagation()}><GripVertical className="h-4 w-4" /></button>
                      {[[-1, ArrowUp, '앞으로'], [1, ArrowDown, '뒤로']].map(([offset, Icon, label]) => {
                        const position = visibleProjects.findIndex((item) => item.id === project.id);
                        const target = visibleProjects[position + Number(offset)];
                        const MoveIcon = Icon as typeof ArrowUp;
                        return <button type="button" key={String(label)} aria-label={`${project.title} ${label} 이동`} disabled={!target || !canReorder} className="rounded-full p-2 disabled:opacity-25" onClick={(event) => { event.stopPropagation(); if (target) void persistOrder(moveProject(visibleProjects.map((item) => item.id), project.id, target.id)); }}><MoveIcon className="h-4 w-4" /></button>;
                      })}
                    </div>}
                  </>}
                  <button
                    ref={(element) => { if (element) projectTriggerRefs.current.set(project.id, element); else projectTriggerRefs.current.delete(project.id); }}
                    type="button"
                    data-project-details
                    aria-label={`${displayTitle} ${language === 'ko' ? '프로젝트 상세 보기' : 'project details'}`}
                    onClick={(event) => { if (event.detail > 0 && drag.suppressClick.current) { drag.suppressClick.current = false; return; } openProjectDetails(project, event.currentTarget); }}
                    className="group flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-cyan-500"
                  >
                  {/* 프로젝트 이미지 */}
                  <div className="relative aspect-[8/5] w-full overflow-hidden bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
                    {project.visualType === 'chart' && (project.chartPoints?.length ?? 0) > 0 ? (
                      <ProjectLineChart points={project.chartPoints ?? []} className="rounded-none" />
                    ) : project.image && (
                      <ProgressiveImage
                        draggable={false}
                        loading="lazy"
                        decoding="async"
                        src={getProjectThumbnail(project)}
                        alt={`${displayTitle} ${language === 'ko' ? '프로젝트 대표 화면' : 'project cover'}`}
                        width={800}
                        height={500}
                        wrapperClassName="h-full w-full"
                        className="h-full w-full object-cover group-hover:scale-110"
                        style={{
                          objectFit: project.thumbnailFit ?? 'cover',
                          objectPosition: project.thumbnailPosition ?? 'center',
                          transform: `scale(${project.thumbnailScale ?? 1})`,
                          transformOrigin: 'center',
                        }}
                      />
                    )}
                    <div className="absolute inset-0 hidden items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:flex">
                      <span className="text-white font-semibold text-sm">{language === 'ko' ? '상세 보기' : 'View Details'}</span>
                    </div>
                  </div>

                  {/* 카테고리 배지 */}
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`inline-flex shrink-0 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap ${
                          categoryMeta[project.category].badgeClass
                        }`}
                      >
                        {categoryLabel(project.category)}
                      </span>
                    </div>

                    {/* 프로젝트 제목 */}
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                      {displayTitle}
                    </h3>

                    {/* 프로젝트 설명 */}
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">
                      {displayDescription}
                    </p>

                    {/* 스택 태그 */}
                    <div className="flex flex-wrap gap-2">
                      {project.stack.slice(0, 3).map((tech, idx) => (
                        <span
                          key={idx}
                          className="text-xs bg-blue-500/20 text-blue-600 dark:text-cyan-400 px-2 py-1 rounded"
                        >
                          {tech.replace(/^#+/, '')}
                        </span>
                      ))}
                      {project.stack.length > 3 && (
                        <span className="text-xs text-gray-500 dark:text-gray-400 px-2 py-1">
                          +{project.stack.length - 3}
                        </span>
                      )}
                    </div>
                    <span className="mt-5 inline-flex min-h-11 items-center text-sm font-extrabold text-violet-600 dark:text-violet-300">
                      {language === 'ko' ? '프로젝트 상세 보기 →' : 'View project details →'}
                    </span>
                  </div>
                  </button>
                </motion.div>
                );
              })}
              {isAdmin && (
                <motion.button
                  type="button"
                  variants={projectCardVariants}
                  whileHover="hover"
                  onClick={() => setEditor('new')}
                  disabled={!canEditProjects}
                  className="flex min-h-[23rem] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-300/70 bg-cyan-50/50 text-cyan-600 transition-colors hover:bg-cyan-100/70 disabled:opacity-50 dark:border-cyan-400/30 dark:bg-cyan-500/5 dark:text-cyan-300 dark:hover:bg-cyan-500/10"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500 text-4xl font-light text-white shadow-lg shadow-cyan-500/25">
                    +
                  </span>
                  <span className="mt-4 text-sm font-semibold">프로젝트 추가</span>
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </div>

      <Suspense fallback={null}>
        {isAdmin && editor && <ProjectEditorModal
          project={editor === 'new' ? undefined : editor}
          category={activeCategory === 'all' ? 'personal' : activeCategory}
          sortOrder={Math.max(0, ...visibleProjects.map((item) => item.sortOrder ?? (Number(item.id) || 0))) + 1}
          onClose={() => setEditor(null)}
          onSaved={(project) => {
            setDatabaseProjects((items) => [...(items ?? []).filter((item) => item.id !== project.id), project]);
            setEditor(null);
            setReload((value) => value + 1);
            onProjectSaved(project);
          }}
        />}
      </Suspense>
      {/* 프로젝트 상세 모달 */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeProjectDetails}
            className="fixed left-0 top-0 z-50 flex h-screen w-screen items-center justify-center bg-black/50 p-4 backdrop-blur-sm supports-[height:100dvh]:h-[100dvh]"
          >
            <motion.div
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-modal-title"
              inert={isViewerOpen}
              tabIndex={-1}
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleModalTouchStart}
              onTouchEnd={handleModalTouchEnd}
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[rgba(222,206,182,0.85)] bg-[rgba(255,253,248,0.75)] shadow-[0_28px_80px_rgba(94,72,47,0.20)] backdrop-blur-xl supports-[height:100dvh]:max-h-[90dvh] dark:border-white/10 dark:bg-slate-900/30 dark:shadow-none"
            >
              <div className="relative min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-8">
                {/* 닫기 버튼 */}
                <button
                  ref={modalCloseRef}
                  type="button"
                  aria-label={language === 'ko' ? '프로젝트 상세 닫기' : 'Close project details'}
                  onClick={closeProjectDetails}
                  className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:hover:bg-white/10 sm:right-6 sm:top-6"
                >
                  <X className="w-6 h-6 text-gray-900 dark:text-white" />
                </button>

                {/* 모달 헤더 */}
                <div className="mb-8">
                  {selectedProject.visualType === 'chart' && (selectedProject.chartPoints?.length ?? 0) > 0 ? (
                    <div className="mb-6 h-72 w-full overflow-hidden rounded-xl border border-cyan-200/70 bg-white/70 p-2 dark:border-cyan-400/15 dark:bg-slate-950/40">
                      <ProjectLineChart key={selectedProject.id} points={selectedProject.chartPoints ?? []} animated />
                    </div>
                  ) : selectedProject.image && (
                    <button type="button" aria-label={`${selectedProject.title} 대표 이미지 확대 보기`} className="mb-6 block h-64 w-full overflow-hidden rounded-xl" onClick={(event) => openImageViewer(event.currentTarget, selectedProject.image)}>
                      <img
                        src={selectedProject.image}
                        alt={selectedProject.title}
                        width={1600}
                        height={1000}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full cursor-zoom-in object-cover"
                        style={{
                          objectFit: selectedProject.thumbnailFit ?? 'cover',
                          objectPosition: selectedProject.thumbnailPosition ?? 'center',
                          transform: `scale(${selectedProject.thumbnailScale ?? 1})`,
                          transformOrigin: 'center',
                        }}
                      />
                    </button>
                  )}
                  <div className="flex flex-col items-start gap-3 mb-4 sm:flex-row sm:items-center sm:justify-between">
                    <h2 id="project-modal-title" className="text-4xl font-bold text-gray-900 dark:text-white">
                      {selectedDisplayTitle}
                    </h2>
                    <span
                      className={`inline-flex shrink-0 text-sm font-bold px-4 py-2 rounded-full whitespace-nowrap ${
                        categoryMeta[selectedProject.category].badgeClass
                      }`}
                    >
                      {categoryLabel(selectedProject.category)}
                    </span>
                  </div>
                </div>

                {/* 모달 콘텐츠 */}
                <div className="space-y-8">
                  {language === 'ko' && (caseStudySummary.length > 0 || selectedCaseStudy?.keyOutcome) && (
                    <section className="rounded-2xl border border-slate-200/80 bg-white/65 p-5 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-6">
                      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                        {caseStudySummary.map(([label, value]) => (
                          <div key={label} className={label === '담당' ? 'sm:col-span-2' : ''}>
                            <dt className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-300">{label}</dt>
                            <dd className="leading-relaxed text-gray-800 dark:text-gray-200">{value}</dd>
                          </div>
                        ))}
                        {selectedCaseStudy?.keyOutcome && (
                          <div className="border-t border-slate-200/80 pt-5 dark:border-white/10 sm:col-span-2">
                            <dt className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-300">{language === 'ko' ? '핵심 성과' : 'Key Outcome'}</dt>
                            <dd className="font-semibold leading-relaxed text-gray-900 dark:text-white">{selectedCaseStudy.keyOutcome}</dd>
                          </div>
                        )}
                      </dl>
                    </section>
                  )}

                  {selectedDetailText('description') && (
                    <p className="whitespace-pre-wrap text-lg leading-relaxed text-gray-700 dark:text-gray-300">
                      {selectedDetailText('description')}
                    </p>
                  )}

                  <section>
                    <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">01</p>
                    <h3 className="mb-3 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '프로젝트 배경과 문제' : 'Background & Problem'}</h3>
                    <p className="leading-relaxed text-gray-700 dark:text-gray-300">{selectedDetailText('overview')}</p>
                  </section>

                  <section>
                    <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">02</p>
                    <h3 className="mb-3 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '목표' : 'Goal'}</h3>
                    <p className="leading-relaxed text-gray-700 dark:text-gray-300">{selectedDetailText('goal')}</p>
                  </section>

                  {language === 'ko' && (selectedCaseStudy?.role || Boolean(selectedCaseStudy?.responsibilities?.length)) && (
                    <section>
                      <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">03</p>
                      <h3 className="mb-3 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '나의 역할' : 'My Role'}</h3>
                      {selectedCaseStudy?.role && <p className="mb-4 font-semibold leading-relaxed text-gray-800 dark:text-gray-200">{selectedCaseStudy.role}</p>}
                      {selectedCaseStudy?.responsibilities && (
                        <ul className="grid gap-3 sm:grid-cols-2">
                          {selectedCaseStudy.responsibilities.map((item) => (
                            <li key={item} className="rounded-xl border border-slate-200/80 bg-white/60 p-4 leading-relaxed text-gray-700 dark:border-white/10 dark:bg-white/5 dark:text-gray-300">{item}</li>
                          ))}
                        </ul>
                      )}
                    </section>
                  )}

                  {language === 'ko' && selectedCaseStudy?.features && selectedCaseStudy.features.length > 0 && (
                    <section>
                      <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">04</p>
                      <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '핵심 기능' : 'Key Features'}</h3>
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {selectedCaseStudy.features.map((feature) => (
                          <li key={feature} className="flex gap-3 rounded-xl bg-slate-100/80 p-4 leading-relaxed text-gray-700 dark:bg-white/5 dark:text-gray-300">
                            <span aria-hidden="true" className="font-bold text-cyan-500">✓</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {language === 'ko' && (Boolean(selectedCaseStudy?.decisions?.length) || challengePairs.length > 0 || Boolean(selectedProject.challengeImages?.length)) && (
                    <section>
                      <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">05</p>
                      <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '기술적·디자인적 의사결정' : 'Technical & Design Decisions'}</h3>
                      {selectedCaseStudy?.decisions && selectedCaseStudy.decisions.length > 0 && (
                        <ul className="mb-6 space-y-3">
                          {selectedCaseStudy.decisions.map((decision) => (
                            <li key={decision} className="flex gap-3 leading-relaxed text-gray-700 dark:text-gray-300">
                              <span aria-hidden="true" className="mt-1 shrink-0 font-bold text-cyan-500">→</span>
                              <span>{decision}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {challengePairs.length > 0 && (
                        <div className="grid gap-4">
                          {challengePairs.map(({ challenge, solution }, index) => (
                            <article key={`${challenge}-${index}`} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/65 dark:border-white/10 dark:bg-white/5">
                              <div className="p-5 sm:p-6">
                                <p className="mb-3 text-xs font-bold tracking-[0.16em] text-amber-600 dark:text-amber-300">CHALLENGE {String(index + 1).padStart(2, '0')}</p>
                                <p className="leading-relaxed text-gray-800 dark:text-gray-200">{challenge}</p>
                              </div>
                              {solution && (
                                <div className="border-t border-slate-200/80 bg-cyan-50/60 p-5 dark:border-white/10 dark:bg-cyan-500/5 sm:p-6">
                                  <p className="mb-3 text-xs font-bold tracking-[0.16em] text-cyan-700 dark:text-cyan-300">SOLUTION</p>
                                  <p className="leading-relaxed text-gray-700 dark:text-gray-300">{solution}</p>
                                </div>
                              )}
                            </article>
                          ))}
                        </div>
                      )}
                      {selectedProject.challengeImages && selectedProject.challengeImages.length > 0 && (
                        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {selectedProject.challengeImages.map((img, idx) => (
                            <button key={img} type="button" className="overflow-hidden rounded-lg bg-gray-100 shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-xl dark:bg-gray-800 dark:hover:shadow-cyan-500/30" onClick={(event) => openImageViewer(event.currentTarget, img)}>
                              <img src={img} alt={`문제 해결 과정 ${idx + 1}`} width={800} height={500} loading="lazy" decoding="async" className="h-48 w-full object-contain p-2" />
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {language === 'ko' && selectedCaseStudy?.results && selectedCaseStudy.results.length > 0 && (
                    <section>
                      <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">06</p>
                      <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '결과와 성과' : 'Results & Outcomes'}</h3>
                      <ul className="space-y-3 rounded-2xl border border-cyan-200/70 bg-cyan-50/55 p-5 dark:border-cyan-400/15 dark:bg-cyan-500/5 sm:p-6">
                        {selectedCaseStudy.results.map((result) => (
                          <li key={result} className="flex gap-3 leading-relaxed text-gray-700 dark:text-gray-300">
                            <span aria-hidden="true" className="shrink-0 font-bold text-cyan-600 dark:text-cyan-300">•</span>
                            <span>{result}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {((selectedProject.outputs?.length ?? 0) > 0 || (selectedProject.detailImages?.length ?? 0) > 0) && (
                    <section>
                      <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">07</p>
                      <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '프로젝트 갤러리' : 'Project Gallery'}</h3>
                      {selectedProject.outputs && selectedProject.outputs.length > 0 && (
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                          {selectedProject.outputs.map((img, idx) => {
                            const isLongPage = isFullPageImage(selectedProject, img);
                            return (
                              <button key={img} type="button" className={`overflow-hidden rounded-lg bg-gray-100 shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-xl dark:bg-gray-800 dark:hover:shadow-cyan-500/30 ${isLongPage ? 'col-span-2 md:col-span-1' : ''}`} onClick={(event) => openImageViewer(event.currentTarget, img, projectGalleryImages)}>
                                <img src={img} alt={`${selectedProject.title} 화면 ${idx + 1}`} width={800} height={500} loading="lazy" decoding="async" className={`w-full ${isLongPage ? 'h-48 object-cover object-top' : 'h-48 object-contain p-2'}`} style={isLongPage ? { objectPosition: selectedProject.thumbnailPosition ?? 'top center' } : undefined} />
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {selectedProject.detailImages && selectedProject.detailImages.length > 0 && (
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {selectedProject.detailImages.map((img, idx) => {
                            const isLongPage = isFullPageImage(selectedProject, img);
                            return (
                              <button key={img} type="button" className="overflow-hidden rounded-lg bg-gray-100 shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-xl dark:bg-gray-800 dark:hover:shadow-cyan-500/30" onClick={(event) => openImageViewer(event.currentTarget, img, projectGalleryImages)}>
                                <img src={img} alt={`${selectedProject.title} 상세 화면 ${idx + 1}`} width={800} height={500} loading="lazy" decoding="async" className={`w-full ${isLongPage ? 'h-72 object-cover object-top' : 'h-56 object-contain p-2'}`} style={isLongPage ? { objectPosition: selectedProject.thumbnailPosition ?? 'top center' } : undefined} />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  )}

                  <section>
                    <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">08</p>
                    <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? (selectedProject.category === 'design' ? '도구와 제작 과정' : '기술 스택') : (selectedProject.category === 'design' ? 'Tools & Process' : 'Tech Stack')}</h3>
                    <div className="flex flex-wrap gap-3">
                      {selectedProject.stack.map((tech) => (
                        <span key={tech} className="rounded-lg bg-blue-500/20 px-4 py-2 text-sm font-semibold text-blue-600 dark:text-cyan-400">{tech.replace(/^#+/, '')}</span>
                      ))}
                    </div>
                  </section>

                  {(selectedProject.sections ?? []).map((section) => (
                    <section key={section.id}>
                      <h3 className="mb-3 text-2xl font-bold text-gray-900 dark:text-white">{section.title}</h3>
                      <p className="whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">{section.content}</p>
                    </section>
                  ))}

                  {language === 'ko' && selectedCaseStudy?.retrospective && (
                    <section>
                      <p className="mb-2 text-sm font-bold tracking-[0.18em] text-cyan-600 dark:text-cyan-300">09</p>
                      <h3 className="mb-3 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '회고와 다음 개선 사항' : 'Retrospective & Next Steps'}</h3>
                      <p className="leading-relaxed text-gray-700 dark:text-gray-300">{selectedCaseStudy.retrospective}</p>
                    </section>
                  )}

                  {selectedProject.projectLinks && selectedProject.projectLinks.length > 0 && (
                    <section>
                      <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">{language === 'ko' ? '게시된 작업 보기' : 'Published Work'}</h3>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {selectedProject.projectLinks.map((projectLink) => (
                          <a key={projectLink.url} href={projectLink.url} target="_blank" rel="noopener noreferrer" className="group rounded-lg border border-slate-200/80 bg-white/70 p-4 text-left shadow-sm transition-all hover:border-cyan-400 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10">
                            <div className="mb-2 flex items-start justify-between gap-3">
                              <p className="text-sm font-bold leading-snug text-gray-900 dark:text-white">{projectLink.title}</p>
                              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                            </div>
                            <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">{projectLink.description}</p>
                          </a>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </div>

              {(selectedProject.github || selectedProject.link) && (
                <footer className="flex shrink-0 gap-3 border-t border-amber-900/15 bg-[#fffcf6] px-5 py-3 dark:border-white/10 dark:bg-slate-900 sm:px-8 sm:py-4">
                  {selectedProject.github && (
                    <a
                      href={selectedProject.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 dark:bg-gray-700 text-white rounded-lg hover:bg-gray-900 dark:hover:bg-gray-600 transition-colors font-semibold"
                    >
                      <Github className="h-5 w-5 shrink-0" />
                      GitHub
                    </a>
                  )}
                  {selectedProject.link && (
                    <a
                      href={selectedProject.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg hover:shadow-lg hover:shadow-blue-500/50 transition-all font-semibold"
                    >
                      <ExternalLink className="h-5 w-5 shrink-0" />
                      {language === 'ko' ? '사이트 방문' : 'Visit Website'}
                    </a>
                  )}
                </footer>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedImage && (
          <motion.div
            key="image-lightbox"
            ref={viewerRef}
            role="dialog"
            aria-modal="true"
            aria-label={language === 'ko' ? '프로젝트 이미지 확대 보기' : 'Expanded project image'}
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
            style={{ touchAction: 'pan-y' }}
            onTouchStart={handleViewerTouchStart}
            onTouchEnd={handleViewerTouchEnd}
            onTouchCancel={() => { viewerTouchStartRef.current = null; }}
            onClick={() => { if (Date.now() >= viewerSwipeHandledUntilRef.current) closeImageViewer(); }}
          >
            <button
              type="button"
              aria-label={language === 'ko' ? '이전 이미지' : 'Previous image'}
              className="fixed left-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-xl transition hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:left-6 sm:h-14 sm:w-14"
              onClick={(event) => { event.stopPropagation(); moveViewer(-1); }}
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label={language === 'ko' ? '다음 이미지' : 'Next image'}
              className="fixed right-3 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-xl transition hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:right-6 sm:h-14 sm:w-14"
              onClick={(event) => { event.stopPropagation(); moveViewer(1); }}
            >
              <ArrowRight className="h-6 w-6" />
            </button>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full max-h-[88vh] overflow-y-auto rounded-2xl bg-gray-950 p-3 shadow-2xl"
            >
              <button
                ref={viewerCloseRef}
                type="button"
                aria-label={language === 'ko' ? '확대 이미지 닫기' : 'Close enlarged image'}
                className="sticky top-0 z-10 ml-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-gray-900 shadow-lg hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                onClick={closeImageViewer}
              >
                <X className="w-6 h-6" />
              </button>
              <img
                src={selectedImage}
                alt={`${selectedProject?.title ?? '프로젝트'} 확대 이미지`}
                width={1600}
                height={1000}
                decoding="async"
                className="mx-auto h-auto w-full rounded-xl bg-gray-900 object-contain"
              />
            </motion.div>
            <AnimatePresence>
              {viewerMessage && (
                <motion.p
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, scale: 0.95, x: '-50%', y: '-50%' }}
                  animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%' }}
                  exit={{ opacity: 0, scale: 0.95, x: '-50%', y: '-50%' }}
                  className="pointer-events-none fixed left-1/2 top-1/2 z-30 whitespace-nowrap rounded-full bg-black/80 px-5 py-3 text-sm font-semibold text-white shadow-2xl sm:text-base"
                >
                  {viewerMessage}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default ProjectSection;
