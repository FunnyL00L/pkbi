import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  BeritaKegiatanDetail,
  CatinPamphletItem,
  CmsIntegrationConfig,
  CmsVillageRecord,
  EccdVillageAgendaItem,
  EccdVillageMarker,
  HarmonyFosterFamily,
  HarmonyPosyanduActivity,
  HarmonyYouthActivity,
  KesproArticleItem,
  KesproInfographicItem,
  PenyakitSeksualEdu,
  QnaFaqItem,
  VideoEdukasi,
} from '../types';
import { useAdminAuth } from './AuthContext';
import {
  CmsSnapshotPayload,
  DEFAULT_INTEGRATION_CONFIG,
  deleteCmsArticleFromFirestore,
  deleteCmsDiseaseFromFirestore,
  deleteCmsFaqFromFirestore,
  deleteCmsInfographicFromFirestore,
  deleteCmsPamphletFromFirestore,
  deleteCmsPosyanduArticleFromFirestore,
  deleteCmsPosyanduFromFirestore,
  deleteCmsVideoFromFirestore,
  deleteCmsYouthArticleFromFirestore,
  deleteFosterFamilyFromFirestore,
  deleteVillageAgendaFromFirestore,
  fetchAdminIntegrationConfig,
  fetchPublicCmsState,
  saveCmsArticleToFirestore,
  saveCmsDiseaseToFirestore,
  saveCmsFaqToFirestore,
  saveCmsInfographicToFirestore,
  saveCmsPamphletToFirestore,
  saveCmsPosyanduArticleToFirestore,
  saveCmsPosyanduToFirestore,
  saveCmsVideoToFirestore,
  saveCmsVillageToFirestore,
  saveCmsYouthArticleToFirestore,
  saveFosterFamilyToFirestore,
  saveIntegrationConfigToFirestore,
  saveVillageAgendaToFirestore,
  subscribeAuthenticatedCmsState,
} from '../services/firestoreCmsService';
import { mergeFosterFamiliesWithCms } from '../utils/childGrowthHelpers';
import { mergeAllVillagesWithCms } from '../utils/cloudinaryGasHelpers';

interface CmsContextValue {
  villages: EccdVillageMarker[];
  fosterFamilies: HarmonyFosterFamily[];
  posyanduList: HarmonyPosyanduActivity[];
  posyanduArticles: BeritaKegiatanDetail[];
  youthArticles: HarmonyYouthActivity[];
  pamphlets: CatinPamphletItem[];
  diseases: PenyakitSeksualEdu[];
  articles: KesproArticleItem[];
  videos: VideoEdukasi[];
  infographics: KesproInfographicItem[];
  faqs: QnaFaqItem[];
  integrationConfig: CmsIntegrationConfig;
  cmsLoading: boolean;
  saveIntegrationConfig: (cfg: CmsIntegrationConfig) => Promise<void>;
  upsertVillage: (village: CmsVillageRecord) => Promise<void>;
  upsertVillageAgenda: (agenda: EccdVillageAgendaItem) => Promise<void>;
  removeVillageAgenda: (agendaId: string, villageId: string) => Promise<void>;
  upsertFosterFamily: (family: HarmonyFosterFamily) => Promise<void>;
  removeFosterFamily: (family: HarmonyFosterFamily) => Promise<void>;
  upsertPosyandu: (item: HarmonyPosyanduActivity) => Promise<void>;
  removePosyandu: (item: HarmonyPosyanduActivity) => Promise<void>;
  upsertPosyanduArticle: (item: BeritaKegiatanDetail) => Promise<void>;
  removePosyanduArticle: (item: BeritaKegiatanDetail) => Promise<void>;
  upsertYouthArticle: (item: HarmonyYouthActivity) => Promise<void>;
  removeYouthArticle: (item: HarmonyYouthActivity) => Promise<void>;
  upsertPamphlet: (item: CatinPamphletItem) => Promise<void>;
  removePamphlet: (item: CatinPamphletItem) => Promise<void>;
  upsertDisease: (item: PenyakitSeksualEdu) => Promise<void>;
  removeDisease: (item: PenyakitSeksualEdu) => Promise<void>;
  upsertArticle: (article: KesproArticleItem) => Promise<void>;
  removeArticle: (article: KesproArticleItem) => Promise<void>;
  upsertVideo: (video: VideoEdukasi) => Promise<void>;
  removeVideo: (video: VideoEdukasi) => Promise<void>;
  upsertInfographic: (item: KesproInfographicItem) => Promise<void>;
  removeInfographic: (item: KesproInfographicItem) => Promise<void>;
  upsertFaq: (faq: QnaFaqItem) => Promise<void>;
  removeFaq: (faq: QnaFaqItem) => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | undefined>(undefined);

/**
 * 100% Firestore-backed CMS Context.
 * Zero hardcoded/dummy seed data fallback: every section displays strictly live database records.
 */
export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin, authReady } = useAdminAuth();

  const [cmsState, setCmsState] = useState<CmsSnapshotPayload>({
    villages: [],
    agendas: [],
    deletedSeedAgendaIds: [],
    fosterFamilies: [],
    posyanduList: [],
    posyanduArticles: [],
    youthArticles: [],
    pamphlets: [],
    diseases: [],
    articles: [],
    videos: [],
    infographics: [],
    faqs: [],
    integrationConfig: DEFAULT_INTEGRATION_CONFIG,
  });
  const [cmsLoading, setCmsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicCmsState()
      .then((res) => {
        if (active) setCmsState((prev) => ({ ...res, integrationConfig: prev.integrationConfig }));
      })
      .finally(() => {
        if (active) setCmsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    if (isAdmin) {
      fetchAdminIntegrationConfig().then((cfg) => {
        setCmsState((prev) => ({ ...prev, integrationConfig: cfg }));
      });
    }
    const unsub = subscribeAuthenticatedCmsState((partial) => {
      setCmsState((prev) => ({
        villages: partial.villages ?? prev.villages,
        agendas: partial.agendas ?? prev.agendas,
        deletedSeedAgendaIds: partial.deletedSeedAgendaIds ?? prev.deletedSeedAgendaIds,
        fosterFamilies: partial.fosterFamilies ?? prev.fosterFamilies,
        posyanduList: partial.posyanduList ?? prev.posyanduList,
        posyanduArticles: partial.posyanduArticles ?? prev.posyanduArticles,
        youthArticles: partial.youthArticles ?? prev.youthArticles,
        pamphlets: partial.pamphlets ?? prev.pamphlets,
        diseases: partial.diseases ?? prev.diseases,
        articles: partial.articles ?? prev.articles,
        videos: partial.videos ?? prev.videos,
        infographics: partial.infographics ?? prev.infographics,
        faqs: partial.faqs ?? prev.faqs,
        integrationConfig: partial.integrationConfig ?? prev.integrationConfig,
      }));
    }, isAdmin);
    return unsub;
  }, [authReady, user, isAdmin]);

  // 100% live Firestore records only (zero dummy seed fallback)
  const villages = useMemo(
    () => mergeAllVillagesWithCms([], cmsState.villages, cmsState.agendas, []),
    [cmsState.villages, cmsState.agendas]
  );

  const fosterFamilies = useMemo(
    () => mergeFosterFamiliesWithCms([], cmsState.fosterFamilies),
    [cmsState.fosterFamilies]
  );

  const posyanduList = useMemo(
    () => cmsState.posyanduList.filter((item) => !item.isDeleted),
    [cmsState.posyanduList]
  );

  const posyanduArticles = useMemo(
    () => cmsState.posyanduArticles.filter((item) => !item.isDeleted),
    [cmsState.posyanduArticles]
  );

  const youthArticles = useMemo(
    () => cmsState.youthArticles.filter((item) => !item.isDeleted),
    [cmsState.youthArticles]
  );

  const pamphlets = useMemo(
    () => cmsState.pamphlets.filter((item) => !item.isDeleted),
    [cmsState.pamphlets]
  );

  const diseases = useMemo(
    () => cmsState.diseases.filter((item) => !item.isDeleted),
    [cmsState.diseases]
  );

  const articles = useMemo(
    () => cmsState.articles.filter((item) => !item.isDeleted),
    [cmsState.articles]
  );

  const videos = useMemo(
    () => cmsState.videos.filter((item) => !item.isDeleted),
    [cmsState.videos]
  );

  const infographics = useMemo(
    () => cmsState.infographics.filter((item) => !item.isDeleted),
    [cmsState.infographics]
  );

  const faqs = useMemo(
    () => cmsState.faqs.filter((item) => !item.isDeleted),
    [cmsState.faqs]
  );

  const saveIntegrationConfig = useCallback(async (cfg: CmsIntegrationConfig) => {
    const saved = await saveIntegrationConfigToFirestore(cfg);
    setCmsState((prev) => ({ ...prev, integrationConfig: saved }));
  }, []);

  const upsertVillage = useCallback(
    async (village: CmsVillageRecord) => {
      const exists = cmsState.villages.some((v) => v.id === village.id);
      const saved = await saveCmsVillageToFirestore(village, exists);
      setCmsState((prev) => ({
        ...prev,
        villages: [saved, ...prev.villages.filter((v) => v.id !== saved.id)],
      }));
    },
    [cmsState.villages]
  );

  const upsertVillageAgenda = useCallback(
    async (agenda: EccdVillageAgendaItem) => {
      const exists = cmsState.agendas.some((a) => a.id === agenda.id);
      const saved = await saveVillageAgendaToFirestore(agenda, exists);
      setCmsState((prev) => ({
        ...prev,
        agendas: [saved, ...prev.agendas.filter((a) => a.id !== saved.id)],
      }));
    },
    [cmsState.agendas]
  );

  const removeVillageAgenda = useCallback(async (agendaId: string, villageId: string) => {
    await deleteVillageAgendaFromFirestore(agendaId, villageId, false);
    setCmsState((prev) => ({
      ...prev,
      agendas: prev.agendas.filter((a) => a.id !== agendaId),
    }));
  }, []);

  const upsertFosterFamily = useCallback(
    async (family: HarmonyFosterFamily) => {
      const exists = cmsState.fosterFamilies.some((f) => f.id === family.id);
      const saved = await saveFosterFamilyToFirestore(family, exists);
      setCmsState((prev) => ({
        ...prev,
        fosterFamilies: [...prev.fosterFamilies.filter((f) => f.id !== saved.id), saved],
      }));
    },
    [cmsState.fosterFamilies]
  );

  const removeFosterFamily = useCallback(async (family: HarmonyFosterFamily) => {
    await deleteFosterFamilyFromFirestore(family, false, true);
    setCmsState((prev) => ({
      ...prev,
      fosterFamilies: prev.fosterFamilies.filter((f) => f.id !== family.id),
    }));
  }, []);

  const upsertPosyandu = useCallback(
    async (item: HarmonyPosyanduActivity) => {
      const exists = cmsState.posyanduList.some((p) => p.id === item.id);
      const saved = await saveCmsPosyanduToFirestore(item, exists);
      setCmsState((prev) => ({
        ...prev,
        posyanduList: [saved, ...prev.posyanduList.filter((p) => p.id !== saved.id)],
      }));
    },
    [cmsState.posyanduList]
  );

  const removePosyandu = useCallback(async (item: HarmonyPosyanduActivity) => {
    await deleteCmsPosyanduFromFirestore(item, false, true);
    setCmsState((prev) => ({
      ...prev,
      posyanduList: prev.posyanduList.filter((p) => p.id !== item.id),
    }));
  }, []);

  const upsertYouthArticle = useCallback(
    async (item: HarmonyYouthActivity) => {
      const exists = cmsState.youthArticles.some((y) => y.id === item.id);
      const saved = await saveCmsYouthArticleToFirestore(item, exists);
      setCmsState((prev) => ({
        ...prev,
        youthArticles: [saved, ...prev.youthArticles.filter((y) => y.id !== saved.id)],
      }));
    },
    [cmsState.youthArticles]
  );

  const removeYouthArticle = useCallback(async (item: HarmonyYouthActivity) => {
    await deleteCmsYouthArticleFromFirestore(item, false, true);
    setCmsState((prev) => ({
      ...prev,
      youthArticles: prev.youthArticles.filter((y) => y.id !== item.id),
    }));
  }, []);

  const upsertPamphlet = useCallback(
    async (item: CatinPamphletItem) => {
      const exists = cmsState.pamphlets.some((p) => p.id === item.id);
      const saved = await saveCmsPamphletToFirestore(item, exists);
      setCmsState((prev) => ({
        ...prev,
        pamphlets: [saved, ...prev.pamphlets.filter((p) => p.id !== saved.id)],
      }));
    },
    [cmsState.pamphlets]
  );

  const removePamphlet = useCallback(async (item: CatinPamphletItem) => {
    await deleteCmsPamphletFromFirestore(item, false, true);
    setCmsState((prev) => ({
      ...prev,
      pamphlets: prev.pamphlets.filter((p) => p.id !== item.id),
    }));
  }, []);

  const upsertDisease = useCallback(
    async (item: PenyakitSeksualEdu) => {
      const exists = cmsState.diseases.some((d) => d.id === item.id);
      const saved = await saveCmsDiseaseToFirestore(item, exists);
      setCmsState((prev) => ({
        ...prev,
        diseases: [saved, ...prev.diseases.filter((d) => d.id !== saved.id)],
      }));
    },
    [cmsState.diseases]
  );

  const removeDisease = useCallback(async (item: PenyakitSeksualEdu) => {
    await deleteCmsDiseaseFromFirestore(item, false, true);
    setCmsState((prev) => ({
      ...prev,
      diseases: prev.diseases.filter((d) => d.id !== item.id),
    }));
  }, []);

  const upsertArticle = useCallback(
    async (article: KesproArticleItem) => {
      const exists = cmsState.articles.some((a) => a.id === article.id);
      const saved = await saveCmsArticleToFirestore(article, exists);
      setCmsState((prev) => ({
        ...prev,
        articles: [saved, ...prev.articles.filter((a) => a.id !== saved.id)],
      }));
    },
    [cmsState.articles]
  );

  const removeArticle = useCallback(async (article: KesproArticleItem) => {
    await deleteCmsArticleFromFirestore(article, false, true);
    setCmsState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== article.id),
    }));
  }, []);

  const upsertVideo = useCallback(
    async (video: VideoEdukasi) => {
      const exists = cmsState.videos.some((v) => v.id === video.id);
      const saved = await saveCmsVideoToFirestore(video, exists);
      setCmsState((prev) => ({
        ...prev,
        videos: [saved, ...prev.videos.filter((v) => v.id !== saved.id)],
      }));
    },
    [cmsState.videos]
  );

  const removeVideo = useCallback(async (video: VideoEdukasi) => {
    await deleteCmsVideoFromFirestore(video, false, true);
    setCmsState((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== video.id),
    }));
  }, []);

  const upsertInfographic = useCallback(
    async (item: KesproInfographicItem) => {
      const exists = cmsState.infographics.some((i) => i.id === item.id);
      const saved = await saveCmsInfographicToFirestore(item, exists);
      setCmsState((prev) => ({
        ...prev,
        infographics: [saved, ...prev.infographics.filter((i) => i.id !== saved.id)],
      }));
    },
    [cmsState.infographics]
  );

  const removeInfographic = useCallback(async (item: KesproInfographicItem) => {
    await deleteCmsInfographicFromFirestore(item, false, true);
    setCmsState((prev) => ({
      ...prev,
      infographics: prev.infographics.filter((i) => i.id !== item.id),
    }));
  }, []);

  const upsertFaq = useCallback(
    async (faq: QnaFaqItem) => {
      const exists = cmsState.faqs.some((f) => f.id === faq.id);
      const saved = await saveCmsFaqToFirestore(faq, exists);
      setCmsState((prev) => ({
        ...prev,
        faqs: [saved, ...prev.faqs.filter((f) => f.id !== saved.id)],
      }));
    },
    [cmsState.faqs]
  );

  const removeFaq = useCallback(async (faq: QnaFaqItem) => {
    await deleteCmsFaqFromFirestore(faq, false, true);
    setCmsState((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((f) => f.id !== faq.id),
    }));
  }, []);

  const upsertPosyanduArticle = useCallback(
    async (item: BeritaKegiatanDetail) => {
      const exists = cmsState.posyanduArticles.some((a) => a.id === item.id);
      const saved = await saveCmsPosyanduArticleToFirestore(item, exists);
      setCmsState((prev) => ({
        ...prev,
        posyanduArticles: [saved, ...prev.posyanduArticles.filter((a) => a.id !== saved.id)],
      }));
    },
    [cmsState.posyanduArticles]
  );

  const removePosyanduArticle = useCallback(async (item: BeritaKegiatanDetail) => {
    await deleteCmsPosyanduArticleFromFirestore(item, false, true);
    setCmsState((prev) => ({
      ...prev,
      posyanduArticles: prev.posyanduArticles.filter((a) => a.id !== item.id),
    }));
  }, []);

  return (
    <CmsContext.Provider
      value={{
        villages,
        fosterFamilies,
        posyanduList,
        posyanduArticles,
        youthArticles,
        pamphlets,
        diseases,
        articles,
        videos,
        infographics,
        faqs,
        integrationConfig: cmsState.integrationConfig,
        cmsLoading,
        saveIntegrationConfig,
        upsertVillage,
        upsertVillageAgenda,
        removeVillageAgenda,
        upsertFosterFamily,
        removeFosterFamily,
        upsertPosyandu,
        removePosyandu,
        upsertPosyanduArticle,
        removePosyanduArticle,
        upsertYouthArticle,
        removeYouthArticle,
        upsertPamphlet,
        removePamphlet,
        upsertDisease,
        removeDisease,
        upsertArticle,
        removeArticle,
        upsertVideo,
        removeVideo,
        upsertInfographic,
        removeInfographic,
        upsertFaq,
        removeFaq,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
};

export const useCmsData = (): CmsContextValue => {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCmsData must be used inside CmsProvider');
  }
  return ctx;
};
