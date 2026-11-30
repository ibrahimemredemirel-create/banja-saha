import React, { useState, useEffect, useRef } from 'react';
import { useData } from '../context/DataContext';
import { List, X, ExternalLink, Calendar, Check, ChevronDown, RotateCcw, MapPin, Tag, Flame, FileCheck, ArrowRight, FileText } from 'lucide-react';
import { getEffectiveToplamKort, sortVisitsLatestFirst, formatDateDisplay, normalizeDateToISO, normalizeKategori, getEffectiveSurec } from '../utils/excelExport';
import { useNavigate } from 'react-router-dom';

const MONTH_NAMES_TR = {
  '01': 'Ocak',
  '02': 'Şubat',
  '03': 'Mart',
  '04': 'Nisan',
  '05': 'Mayıs',
  '06': 'Haziran',
  '07': 'Temmuz',
  '08': 'Ağustos',
  '09': 'Eylül',
  '10': 'Ekim',
  '11': 'Kasım',
  '12': 'Aralık'
};

const formatYearMonthTR = (ym, currentYm) => {
  if (ym === 'BELIRTILMEDI') return 'Tarihi Belirtilmeyenler';
  const [yyyy, mm] = (ym || '').split('-');
  if (!yyyy || !mm) return ym;
  const label = `${MONTH_NAMES_TR[mm] || mm} ${yyyy}`;
  return ym === currentYm ? `${label} (Bu Ay)` : label;
};

const DashboardPage = () => {
  const { facilities, visits, contracts = [] } = useData();
  const navigate = useNavigate();
  const [selectedCities, setSelectedCities] = useState([]); // Boş dizi = TÜM İLLER
  const [selectedMonths, setSelectedMonths] = useState([]); // Boş dizi = TÜM ZAMANLAR (ALL TIME)
  const [selectedCategories, setSelectedCategories] = useState([]); // Boş dizi = TÜM KATEGORİLER
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [activeModalKey, setActiveModalKey] = useState(null);
  const monthDropdownRef = useRef(null);
  const cityDropdownRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveModalKey(null);
        setShowMonthDropdown(false);
        setShowCityDropdown(false);
      }
    };
    const handleClickOutside = (e) => {
      if (monthDropdownRef.current && !monthDropdownRef.current.contains(e.target)) {
        setShowMonthDropdown(false);
      }
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target)) {
        setShowCityDropdown(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const registeredCities = Array.from(
    new Set(facilities.map(f => (f.il || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'tr'));

  const toggleCitySelection = (city) => {
    setSelectedCities(prev =>
      prev.includes(city) ? prev.filter(c => c !== city) : [...prev, city]
    );
  };

  const selectAllCities = () => {
    setSelectedCities([]);
  };

  // 1. İl filtresine göre tesisler
  const cityFilteredFacilities = selectedCities.length === 0
    ? facilities
    : facilities.filter(f => selectedCities.includes(f.il));

  // Kategori seçenekleri ve bu illerdeki tesis sayıları (T1, T2, T3, TEST / DENEME)
  const STANDARD_CATEGORIES = ['T1', 'T2', 'T3', 'TEST / DENEME'];

  const { categoryList, categoryCounts } = React.useMemo(() => {
    const counts = { 'T1': 0, 'T2': 0, 'T3': 0, 'TEST / DENEME': 0 };
    let unassigned = 0;

    cityFilteredFacilities.forEach(f => {
      const cat = normalizeKategori(f.kategori);
      if (!cat) {
        unassigned++;
      } else if (counts[cat] !== undefined) {
        counts[cat]++;
      } else {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    });

    const list = [...STANDARD_CATEGORIES];
    if (unassigned > 0) {
      counts['BELİRTİLMEMİŞ'] = unassigned;
      list.push('BELİRTİLMEMİŞ');
    }

    return { categoryList: list, categoryCounts: counts };
  }, [cityFilteredFacilities]);

  const toggleCategorySelection = (cat) => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const selectAllCategories = () => {
    setSelectedCategories([]);
  };

  // 2. Kategori filtresi de uygulanmış tesisler
  const filteredFacilities = cityFilteredFacilities.filter(f => {
    if (selectedCategories.length === 0) return true;
    const cat = normalizeKategori(f.kategori) || 'BELİRTİLMEMİŞ';
    return selectedCategories.includes(cat);
  });

  // Current YYYY-MM for "BU AY YAPILAN ZİYARET SAYISI"
  const currentYearMonth = new Date().toISOString().slice(0, 7);

  // Mevcut ay + son 6 ay + verilerde geçen tüm ayları birleştir
  const availableMonths = React.useMemo(() => {
    const monthSet = new Set();
    monthSet.add(currentYearMonth);

    // Son 6 ayı her zaman seçeneklerde göster
    const now = new Date();
    for (let i = 1; i <= 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthSet.add(ym);
    }

    let hasUndated = false;
    visits.forEach(v => {
      const iso = normalizeDateToISO(v.ziyaretTarihi);
      if (iso && /^\d{4}-\d{2}/.test(iso)) {
        monthSet.add(iso.slice(0, 7));
      } else {
        hasUndated = true;
      }
    });

    contracts.forEach(c => {
      const iso = normalizeDateToISO(c.sozlesmeTarihi || c.baslangicTarihi);
      if (iso && /^\d{4}-\d{2}/.test(iso)) {
        monthSet.add(iso.slice(0, 7));
      }
    });

    const sorted = Array.from(monthSet).sort((a, b) => b.localeCompare(a));
    if (hasUndated) {
      sorted.push('BELIRTILMEDI');
    }
    return sorted;
  }, [visits, contracts, currentYearMonth]);

  const toggleMonthSelection = (ym) => {
    setSelectedMonths(prev =>
      prev.includes(ym) ? prev.filter(m => m !== ym) : [...prev, ym]
    );
  };

  const selectAllTime = () => {
    setSelectedMonths([]);
  };

  // Helper: Bir ziyaretin tesise ait olup olmadığını kontrol et (hem ID hem Tesis Adı ile)
  const isVisitForFacility = (v, fac) => {
    if (!v || !fac) return false;
    if (v.facilityId && fac.id && String(v.facilityId).trim() === String(fac.id).trim()) return true;
    if (v.tesisAdi && fac.tesis) {
      const vName = String(v.tesisAdi).trim().toLocaleLowerCase('tr-TR');
      const fName = String(fac.tesis).trim().toLocaleLowerCase('tr-TR');
      if (vName && fName && vName === fName) return true;
    }
    return false;
  };

  // İl ve kategori filtresine uyan tesislerin tüm ziyaretleri
  const facFilteredVisits = visits.filter(v =>
    filteredFacilities.some(f => isVisitForFacility(v, f))
  );

  // Zaman filtresi de uygulanmış ziyaretler (selectedMonths boşsa Tüm Zamanlar)
  const filteredVisits = selectedMonths.length === 0
    ? facFilteredVisits
    : facFilteredVisits.filter(v => {
        const iso = normalizeDateToISO(v.ziyaretTarihi);
        const ym = iso && /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7) : 'BELIRTILMEDI';
        return selectedMonths.includes(ym);
      });

  // Data subsets for each card
  const visitedFacilitiesList = filteredFacilities.filter(f =>
    filteredVisits.some(v => isVisitForFacility(v, f))
  );

  const thisMonthVisitsList = sortVisitsLatestFirst(
    facFilteredVisits.filter(v => normalizeDateToISO(v.ziyaretTarihi).startsWith(currentYearMonth))
  );
  const allVisitsList = sortVisitsLatestFirst(filteredVisits);

  const acikKortFacilities = filteredFacilities.filter(f => (parseInt(f.acikKort || 0) || 0) > 0);
  const kapaliKortFacilities = filteredFacilities.filter(f => (parseInt(f.kapaliKort || 0) || 0) > 0);
  const doubleKortFacilities = filteredFacilities.filter(f => (parseInt(f.doubleKort || 0) || 0) > 0);
  const singleKortFacilities = filteredFacilities.filter(f => (parseInt(f.singleKort || 0) || 0) > 0);

  const teklifVerildiVisits = sortVisitsLatestFirst(
    filteredVisits.filter(v => v.ziyaretSonucu === 'TEKLİF VERİLDİ')
  );
  const teklifVerilmediVisits = sortVisitsLatestFirst(
    filteredVisits.filter(
      v => v.ziyaretSonucu === 'TEKLİF VERİLMEDİ' || v.ziyaretSonucu === 'TEKLİF VERİLECEK'
    )
  );
  const gorusmeDevamVisits = sortVisitsLatestFirst(
    filteredVisits.filter(v => v.ziyaretSonucu === 'GÖRÜŞME DEVAM EDİYOR')
  );
  const olumsuzVisits = sortVisitsLatestFirst(
    filteredVisits.filter(v => v.ziyaretSonucu === 'OLUMSUZ')
  );
  const sozlesmeImzalandiVisits = sortVisitsLatestFirst(
    filteredVisits.filter(v => v.ziyaretSonucu === 'SÖZLEŞME İMZALANDI')
  );

  // --- SÖZLEŞME VERİLERİ (CONTRACTS) ---
  // İl ve kategori filtresine uyan sözleşmeler
  const facFilteredContracts = contracts.filter(c => {
    if (!c.facilityId && c.tesisAdi) {
      return filteredFacilities.some(f => (f.tesis || '').trim().toLocaleLowerCase('tr-TR') === (c.tesisAdi || '').trim().toLocaleLowerCase('tr-TR'));
    }
    return filteredFacilities.some(f => f.id === c.facilityId);
  });

  // Zaman filtresi uygulanmış sözleşmeler (İmza / başlangıç tarihine göre)
  const filteredContracts = selectedMonths.length === 0
    ? facFilteredContracts
    : facFilteredContracts.filter(c => {
        const iso = normalizeDateToISO(c.sozlesmeTarihi || c.baslangicTarihi);
        const ym = iso && /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7) : 'BELIRTILMEDI';
        return selectedMonths.includes(ym);
      });

  // Bu ay imzalanan sözleşmeler
  const thisMonthContracts = facFilteredContracts.filter(c => {
    const iso = normalizeDateToISO(c.sozlesmeTarihi || c.baslangicTarihi);
    return iso && iso.startsWith(currentYearMonth);
  });

  // Aktif sözleşmeler (Durumu aktif ve süresi dolmamış olanlar)
  const todayStr = new Date().toISOString().split('T')[0];
  const activeContracts = facFilteredContracts.filter(c => {
    if (c.durum === 'FESHEDİLDİ' || c.durum === 'SÜRESİ DOLDU') return false;
    if (c.bitisTarihi && c.bitisTarihi < todayStr) return false;
    return true;
  });

  // Tekil sözleşmeli tesis sayıları
  const allTimeContractFacilityIds = new Set(facFilteredContracts.map(c => c.facilityId || c.tesisAdi));
  const periodContractFacilityIds = new Set(filteredContracts.map(c => c.facilityId || c.tesisAdi));
  const activeContractFacilityIds = new Set(activeContracts.map(c => c.facilityId || c.tesisAdi));

  // Görüşme şekli (türü) bazında ziyaretler
  const normalizeGorusmeSekli = (raw) => {
    const s = (raw || '').toString().toLocaleUpperCase('tr-TR');
    if (!s) return '';
    if (s.includes('ONLİNE') || s.includes('ONLINE')) return 'ONLINE';
    if (s.includes('YÜZ') || s.includes('YUZ')) return 'YUZYUZE';
    if (s.includes('WHATSAPP') || s === 'WP') return 'WHATSAPP';
    if (s.includes('TELEFON') || s === 'TEL') return 'TELEFON';
    if (s.includes('POSTA') || s.includes('MAİL') || s.includes('MAIL')) return 'EPOSTA';
    return '';
  };
  const GORUSME_TURU_CARDS = [
    { key: 'GORUSME_ONLINE', code: 'ONLINE', label: 'ONLİNE', color: '#00d2ff' },
    { key: 'GORUSME_YUZYUZE', code: 'YUZYUZE', label: 'YÜZ YÜZE', color: 'var(--accent-lime)' },
    { key: 'GORUSME_TELEFON', code: 'TELEFON', label: 'TELEFON', color: '#38bdf8' },
    { key: 'GORUSME_WHATSAPP', code: 'WHATSAPP', label: 'WHATSAPP', color: '#25d366' },
    { key: 'GORUSME_EPOSTA', code: 'EPOSTA', label: 'E-POSTA', color: '#a78bfa' }
  ].map(card => {
    const items = sortVisitsLatestFirst(
      filteredVisits.filter(v => normalizeGorusmeSekli(v.gorusmeSekli) === card.code)
    );
    return {
      ...card,
      items,
      count: items.length,
      facilityCount: new Set(items.map(v => v.facilityId)).size
    };
  });

  // KPI Counts
  const kayitliTesisSayisi = filteredFacilities.length;
  const ziyaretEdilenTesisSayisi = visitedFacilitiesList.length;
  const buAyZiyaretSayisi = thisMonthVisitsList.length;
  const toplamZiyaretSayisi = allVisitsList.length;
  const acikKortluTesisSayisi = acikKortFacilities.length;
  const kapaliKortluTesisSayisi = kapaliKortFacilities.length;
  const doubleKortluTesisSayisi = doubleKortFacilities.length;
  const singleKortluTesisSayisi = singleKortFacilities.length;

  const teklifVerildiCount = teklifVerildiVisits.length;
  const teklifVerilmediCount = teklifVerilmediVisits.length;
  const gorusmeDevamCount = gorusmeDevamVisits.length;
  const sozlesmeImzalandiCount = sozlesmeImzalandiVisits.length;
  const olumsuzCount = olumsuzVisits.length;

  const teklifVerildiFacilityCount = new Set(teklifVerildiVisits.map(v => v.facilityId)).size;
  const teklifVerilmediFacilityCount = new Set(teklifVerilmediVisits.map(v => v.facilityId)).size;
  const gorusmeDevamFacilityCount = new Set(gorusmeDevamVisits.map(v => v.facilityId)).size;
  const sozlesmeImzalandiFacilityCount = new Set(sozlesmeImzalandiVisits.map(v => v.facilityId)).size;
  const olumsuzFacilityCount = new Set(olumsuzVisits.map(v => v.facilityId)).size;

  // --- TEKLİF & SÖZLEŞME SÜREÇLERİ (PIPELINE) HESAPLAMALARI ---
  const teklifSurecleriMap = React.useMemo(() => {
    const map = {
      'TEKLİF VERİLDİ': [],
      'TEKLİF İNCELENİYOR': [],
      'TEKLİF REVİZE İSTENDİ': [],
      'TEKLİF KABUL EDİLDİ': [],
      'TEKLİF KABUL EDİLMEDİ': []
    };
    filteredVisits.forEach(v => {
      const eff = getEffectiveSurec(v);
      if (eff.surec === 'TEKLİF' && map[eff.surecDurumu]) {
        map[eff.surecDurumu].push(v);
      }
    });
    return map;
  }, [filteredVisits]);

  // Sözleşme imzalayan tesislerin tanımlayıcıları (facilityId ve tesisAdi)
  const signedFacilityIdentifiers = React.useMemo(() => {
    const ids = new Set();
    const names = new Set();

    const addIdent = (fid, fname) => {
      if (fid) ids.add(String(fid).trim());
      if (fname) names.add(String(fname).trim().toLocaleLowerCase('tr-TR'));
    };

    // 1. Ziyaretlerinde SÖZLEŞME İMZALANDI olanlar
    filteredVisits.forEach(v => {
      const eff = getEffectiveSurec(v);
      if (eff.surecDurumu === 'SÖZLEŞME İMZALANDI' || v.ziyaretSonucu === 'SÖZLEŞME İMZALANDI') {
        addIdent(v.facilityId, v.tesisAdi);
      }
    });

    // 2. Sözleşmeler tablosundaki tesisler (Feshedilmemiş sözleşmeler)
    facFilteredContracts.forEach(c => {
      if (c.durum !== 'FESHEDİLDİ') {
        addIdent(c.facilityId, c.tesisAdi);
      }
    });

    // 3. Eşleşen tesis listesinden hem id hem isim normalize et
    facilities.forEach(f => {
      const fName = (f.tesis || '').trim().toLocaleLowerCase('tr-TR');
      const fId = String(f.id).trim();
      if (ids.has(fId) || names.has(fName)) {
        ids.add(fId);
        if (fName) names.add(fName);
      }
    });

    return { ids, names };
  }, [filteredVisits, facFilteredContracts, facilities]);

  const isFacilitySigned = React.useCallback((item) => {
    if (!item) return false;
    const fId = item.facilityId ? String(item.facilityId).trim() : null;
    const fName = (item.tesisAdi || item.tesis || '').trim().toLocaleLowerCase('tr-TR');
    if (fId && signedFacilityIdentifiers.ids.has(fId)) return true;
    if (fName && signedFacilityIdentifiers.names.has(fName)) return true;
    return false;
  }, [signedFacilityIdentifiers]);

  const SOZLESME_SURECI_AKTIF_DURUMLARI = [
    'SÖZLEŞME GÖNDERİLDİ',
    'SÖZLEŞME İNCELENİYOR',
    'SÖZLEŞME REVİZE İSTENDİ'
  ];

  const sozlesmeSurecleriMap = React.useMemo(() => {
    const map = {
      'SÖZLEŞME GÖNDERİLDİ': [],
      'SÖZLEŞME İNCELENİYOR': [],
      'SÖZLEŞME REVİZE İSTENDİ': [],
      'SÖZLEŞME İMZALANDI': [],
      'SÖZLEŞME KABUL EDİLMEDİ': []
    };
    filteredVisits.forEach(v => {
      const eff = getEffectiveSurec(v);
      if (eff.surec === 'SÖZLEŞME' && map[eff.surecDurumu]) {
        // Tesis zaten sözleşme imzaladıysa, devam eden ara süreç adımlarında tekrar sayılmasın
        if (eff.surecDurumu !== 'SÖZLEŞME İMZALANDI' && isFacilitySigned(v)) {
          return;
        }
        map[eff.surecDurumu].push(v);
      }
    });
    return map;
  }, [filteredVisits, isFacilitySigned]);

  const surecVisitsMap = React.useMemo(() => {
    const genel = [];
    const teklif = [];
    const sozlesme = [];
    filteredVisits.forEach(v => {
      const eff = getEffectiveSurec(v);
      if (eff.surec === 'TEKLİF') {
        teklif.push(v);
      } else if (eff.surec === 'SÖZLEŞME') {
        // Sözleşme aşamasındaki tesislerde "SÖZLEŞME İMZALANDI" seçeneği olanlar gösterilmez,
        // sadece sözleşme imzalananlarda gösterilir.
        // Sözleşme sürecinde sadece SÖZLEŞME GÖNDERİLDİ, SÖZLEŞME İNCELENİYOR, SÖZLEŞME REVİZE İSTENDİ listelenir.
        if (SOZLESME_SURECI_AKTIF_DURUMLARI.includes(eff.surecDurumu) && !isFacilitySigned(v)) {
          sozlesme.push(v);
        }
      } else {
        genel.push(v);
      }
    });
    return { genel, teklif, sozlesme };
  }, [filteredVisits, isFacilitySigned]);

  const getPipelineFacilityCount = (list = []) => {
    return new Set(list.map(v => v.facilityId || v.tesisAdi)).size;
  };

  // Ziyaret listesini tesislere göre grupla
  const groupVisitsByFacility = (visitItems = []) => {
    const map = new Map();
    visitItems.forEach(v => {
      const fac = facilities.find(f => isVisitForFacility(v, f));
      const key = fac?.id || v.facilityId || v.tesisAdi || v.id;
      if (!map.has(key)) {
        map.set(key, {
          key,
          facility: fac || null,
          tesisAdi: fac?.tesis || v.tesisAdi || 'Bilinmeyen Tesis',
          il: fac?.il || '-',
          ilce: fac?.ilce || '',
          visits: []
        });
      }
      map.get(key).visits.push(v);
    });
    return Array.from(map.values()).map(group => ({
      ...group,
      visits: sortVisitsLatestFirst(group.visits)
    }));
  };

  const visitCoveragePercent = kayitliTesisSayisi > 0
    ? Math.min(100, Math.round((ziyaretEdilenTesisSayisi / kayitliTesisSayisi) * 100))
    : 0;

  // Sık etkileşime girilen tesisler (Son 1 ayda en çok gidilenler)
  const topInteractedFacilities = React.useMemo(() => {
    const now = new Date();
    // Son 30 gün başlangıç tarihi (YYYY-MM-DD)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgoISO = thirtyDaysAgo.toISOString().split('T')[0];
    const todayISO = now.toISOString().split('T')[0];

    const list = filteredFacilities.map(fac => {
      // Tesise ait tüm ziyaretler (tarihe göre yeniden eskiye)
      const facAllVisits = sortVisitsLatestFirst(
        facFilteredVisits.filter(v => isVisitForFacility(v, fac))
      );

      // Son 1 ay (son 30 gün) içindeki ziyaretler
      const facLastMonthVisits = facAllVisits.filter(v => {
        const iso = normalizeDateToISO(v.ziyaretTarihi);
        if (!iso) return false;
        return iso >= thirtyDaysAgoISO && iso <= todayISO;
      });

      // Filtrelenmiş ziyaretler (zaman filtresi aktifse)
      const facFilteredVisitsList = sortVisitsLatestFirst(
        filteredVisits.filter(v => isVisitForFacility(v, fac))
      );

      const latestVisit = facAllVisits[0] || null;

      return {
        facility: fac,
        lastMonthCount: facLastMonthVisits.length,
        periodCount: facFilteredVisitsList.length,
        totalCount: facAllVisits.length,
        latestVisit,
        visits: facAllVisits,
        lastMonthVisits: facLastMonthVisits
      };
    }).filter(item => item.totalCount > 0);

    // Sıralama mantığı:
    // 1. Son 1 aydaki (veya seçili dönemdeki) ziyaret sayısı en yüksek olanlar
    // 2. Eşitlikte: Toplam ziyaret sayısı en yüksek olanlar
    // 3. Eşitlikte: En son ziyaret tarihi en yeni olanlar
    list.sort((a, b) => {
      const countA = selectedMonths.length > 0 ? a.periodCount : a.lastMonthCount;
      const countB = selectedMonths.length > 0 ? b.periodCount : b.lastMonthCount;

      if (countB !== countA) {
        return countB - countA;
      }
      if (b.totalCount !== a.totalCount) {
        return b.totalCount - a.totalCount;
      }
      const dateA = normalizeDateToISO(a.latestVisit?.ziyaretTarihi) || '';
      const dateB = normalizeDateToISO(b.latestVisit?.ziyaretTarihi) || '';
      return dateB.localeCompare(dateA);
    });

    return list.slice(0, 10);
  }, [filteredFacilities, facFilteredVisits, filteredVisits, selectedMonths]);

  const getDashboardTitle = () => {
    if (selectedCities.length === 0) {
      return 'Tüm Türkiye Saha ve Kort Dashboard';
    }
    if (selectedCities.length === 1) {
      return `${selectedCities[0]} Saha Raporu`;
    }
    if (selectedCities.length <= 3) {
      return `${selectedCities.join(', ')} Saha Raporu`;
    }
    return `${selectedCities.slice(0, 3).join(', ')} +${selectedCities.length - 3} İl Saha Raporu`;
  };

  const getFilterSummaryText = () => {
    const parts = [];
    if (selectedCities.length === 1) parts.push(selectedCities[0]);
    else if (selectedCities.length > 1) parts.push(`${selectedCities.length} İl Seçili`);
    if (selectedCategories.length > 0) parts.push(`Kategori: ${selectedCategories.join(', ')}`);
    if (selectedMonths.length === 1) parts.push(formatYearMonthTR(selectedMonths[0], currentYearMonth));
    else if (selectedMonths.length > 1) parts.push(`${selectedMonths.length} Ay Seçili`);
    return parts.length > 0 ? `${parts.join(' • ')} AKTİF` : 'DETAYLI KAYIT LİSTESİ';
  };

  // Modal configuration map
  const MODAL_CONFIG = {
    KAYITLI_TESIS: {
      title: 'Kayıtlı Tesisler Listesi',
      type: 'facility',
      items: filteredFacilities
    },
    ZIYARET_EDILEN_TESIS: {
      title: 'Ziyaret Edilen Tesisler Listesi',
      type: 'visited_facility',
      items: visitedFacilitiesList
    },
    BU_AY_ZIYARET: {
      title: 'Bu Ay Yapılan Ziyaretler',
      type: 'visit',
      items: thisMonthVisitsList
    },
    TOPLAM_ZIYARET: {
      title: 'Toplam Ziyaretler Listesi',
      type: 'visit',
      items: allVisitsList
    },
    ACIK_KORT: {
      title: 'Açık Kortu Olan Tesisler',
      type: 'facility',
      items: acikKortFacilities
    },
    KAPALI_KORT: {
      title: 'Kapalı Kortu Olan Tesisler',
      type: 'facility',
      items: kapaliKortFacilities
    },
    DOUBLE_KORT: {
      title: 'Double Kortu Olan Tesisler',
      type: 'facility',
      items: doubleKortFacilities
    },
    SINGLE_KORT: {
      title: 'Single Kortu Olan Tesisler',
      type: 'facility',
      items: singleKortFacilities
    },
    TEKLIF_VERILDI: {
      title: 'Ziyaret Sonucu: Teklif Verildi',
      type: 'visit',
      items: teklifVerildiVisits
    },
    TEKLIF_VERILMEDI: {
      title: 'Ziyaret Sonucu: Teklif Verilmedi / Verilecek',
      type: 'visit',
      items: teklifVerilmediVisits
    },
    GORUSME_DEVAM: {
      title: 'Ziyaret Sonucu: Görüşme Devam Ediyor',
      type: 'visit',
      items: gorusmeDevamVisits
    },
    OLUMSUZ: {
      title: 'Ziyaret Sonucu: Olumsuz',
      type: 'visit',
      items: olumsuzVisits
    },
    SOZLESME_IMZALANDI: {
      title: 'Ziyaret Sonucu: Sözleşme İmzalandı',
      type: 'visit',
      items: sozlesmeImzalandiVisits
    },
    SOZLESMELI_TESIS: {
      title: 'Tüm Sözleşmeli Tesisler (All-Time)',
      type: 'contract',
      items: facFilteredContracts
    },
    DONEM_SOZLESMELER: {
      title: selectedMonths.length === 0 ? 'İmzalanan Tüm Sözleşmeler' : 'Seçili Dönemde İmzalanan Sözleşmeler',
      type: 'contract',
      items: filteredContracts
    },
    BU_AY_SOZLESMELER: {
      title: 'Bu Ay İmzalanan Sözleşmeler',
      type: 'contract',
      items: thisMonthContracts
    },
    AKTIF_SOZLESMELER: {
      title: 'Aktif Sözleşmeler',
      type: 'contract',
      items: activeContracts
    },
    ASAMA_GENEL_GORUSME: {
      title: 'Genel Görüşme Yapılan Tesisler',
      type: 'visit',
      items: sortVisitsLatestFirst(surecVisitsMap.genel)
    },
    ASAMA_TEKLIF: {
      title: 'Teklif Aşamasındaki Tesisler',
      type: 'visit',
      items: sortVisitsLatestFirst(surecVisitsMap.teklif)
    },
    ASAMA_SOZLESME: {
      title: 'Sözleşme Sürecindeki Tesisler (Gönderildi / İnceleniyor / Revize İstendi)',
      type: 'visit',
      items: sortVisitsLatestFirst(surecVisitsMap.sozlesme)
    },
    PIPE_TEKLIF_VERILDI: {
      title: 'Teklif Süreci: Teklif Verildi',
      type: 'visit',
      items: sortVisitsLatestFirst(teklifSurecleriMap['TEKLİF VERİLDİ'] || [])
    },
    PIPE_TEKLIF_INCELENIYOR: {
      title: 'Teklif Süreci: Teklif İnceleniyor',
      type: 'visit',
      items: sortVisitsLatestFirst(teklifSurecleriMap['TEKLİF İNCELENİYOR'] || [])
    },
    PIPE_TEKLIF_REVIZE: {
      title: 'Teklif Süreci: Teklif Revize İstendi',
      type: 'visit',
      items: sortVisitsLatestFirst(teklifSurecleriMap['TEKLİF REVİZE İSTENDİ'] || [])
    },
    PIPE_TEKLIF_KABUL: {
      title: 'Teklif Süreci: Teklif Kabul Edildi',
      type: 'visit',
      items: sortVisitsLatestFirst(teklifSurecleriMap['TEKLİF KABUL EDİLDİ'] || [])
    },
    PIPE_TEKLIF_RED: {
      title: 'Teklif Süreci: Teklif Kabul Edilmedi',
      type: 'visit',
      items: sortVisitsLatestFirst(teklifSurecleriMap['TEKLİF KABUL EDİLMEDİ'] || [])
    },
    PIPE_SOZLESME_GONDERILDI: {
      title: 'Sözleşme Süreci: Sözleşme Gönderildi',
      type: 'visit',
      items: sortVisitsLatestFirst(sozlesmeSurecleriMap['SÖZLEŞME GÖNDERİLDİ'] || [])
    },
    PIPE_SOZLESME_INCELENIYOR: {
      title: 'Sözleşme Süreci: Sözleşme İnceleniyor',
      type: 'visit',
      items: sortVisitsLatestFirst(sozlesmeSurecleriMap['SÖZLEŞME İNCELENİYOR'] || [])
    },
    PIPE_SOZLESME_REVIZE: {
      title: 'Sözleşme Süreci: Sözleşme Revize İstendi',
      type: 'visit',
      items: sortVisitsLatestFirst(sozlesmeSurecleriMap['SÖZLEŞME REVİZE İSTENDİ'] || [])
    },
    PIPE_SOZLESME_IMZALANDI: {
      title: 'Sözleşme Süreci: Sözleşme İmzalandı',
      type: 'visit',
      items: sortVisitsLatestFirst(sozlesmeSurecleriMap['SÖZLEŞME İMZALANDI'] || [])
    },
    PIPE_SOZLESME_RED: {
      title: 'Sözleşme Süreci: Sözleşme Kabul Edilmedi',
      type: 'visit',
      items: sortVisitsLatestFirst(sozlesmeSurecleriMap['SÖZLEŞME KABUL EDİLMEDİ'] || [])
    },
    ...Object.fromEntries(
      GORUSME_TURU_CARDS.map(card => [
        card.key,
        { title: `Görüşme Türü: ${card.label}`, type: 'visit', items: card.items }
      ])
    )
  };

  const activeModal = activeModalKey ? MODAL_CONFIG[activeModalKey] : null;

  const renderCardHeader = (title, modalKey) => (
    <div className="stat-header">
      <span className="stat-title">{title}</span>
      <button
        type="button"
        onClick={() => setActiveModalKey(modalKey)}
        style={{
          background: 'rgba(0, 210, 255, 0.1)',
          border: '1px solid rgba(0, 210, 255, 0.28)',
          color: 'var(--primary-color)',
          borderRadius: '6px',
          width: '28px',
          height: '28px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'all 0.2s',
          marginTop: '-2px'
        }}
        title="Detaylı Listeyi Gör"
      >
        <List size={15} />
      </button>
    </div>
  );

  return (
    <div className="page-flex-container">
      {/* Üst Başlık ve İlerleme Çizgisi (Sabit kalır) */}
      <div className="sticky-filter-section">
        <div className="dashboard-card" style={{ padding: '1.25rem 1.5rem', marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span className="section-label">GENEL SAHA ÖZETİ</span>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                {getDashboardTitle()}
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {/* ÇOKLU SEÇİMLİ ZAMAN FİLTRESİ */}
              <div ref={monthDropdownRef} style={{ position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    ZAMAN:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMonthDropdown(prev => !prev);
                      setShowCityDropdown(false);
                    }}
                    className="form-control"
                    style={{
                      minWidth: '200px',
                      padding: '0.45rem 0.75rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      borderColor: selectedMonths.length > 0 ? 'var(--primary-color)' : 'var(--border-color)'
                    }}
                  >
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontSize: '0.83rem',
                      fontWeight: 600,
                      color: selectedMonths.length > 0 ? 'var(--primary-color)' : 'var(--text-main)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '170px'
                    }}>
                      <Calendar size={14} color="var(--primary-color)" style={{ flexShrink: 0 }} />
                      {selectedMonths.length === 0
                        ? 'TÜM ZAMANLAR'
                        : selectedMonths.length === 1
                          ? formatYearMonthTR(selectedMonths[0], currentYearMonth)
                          : `${selectedMonths.length} Ay Seçili`}
                    </span>
                    <ChevronDown size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  </button>
                </div>

                {showMonthDropdown && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '0.4rem',
                    width: '285px',
                    maxHeight: '340px',
                    overflowY: 'auto',
                    backgroundColor: 'var(--dropdown-bg)',
                    border: '1px solid var(--primary-color)',
                    borderRadius: '10px',
                    boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
                    zIndex: 120,
                    padding: '0.45rem'
                  }}>
                    {/* TÜM ZAMANLAR (ALL TIME) SEÇENEĞİ */}
                    <div
                      onClick={selectAllTime}
                      style={{
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: selectedMonths.length === 0 ? 'rgba(0, 210, 255, 0.16)' : 'transparent',
                        color: selectedMonths.length === 0 ? 'var(--primary-color)' : 'var(--text-main)',
                        fontWeight: 700,
                        fontSize: '0.83rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        marginBottom: '0.3rem'
                      }}
                    >
                      <span>TÜM ZAMANLAR (ALL TIME)</span>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '4px',
                        border: selectedMonths.length === 0 ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                        backgroundColor: selectedMonths.length === 0 ? 'var(--primary-color)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {selectedMonths.length === 0 && <Check size={13} color="#051014" strokeWidth={3} />}
                      </div>
                    </div>

                    <div style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      letterSpacing: '0.04em'
                    }}>
                      AY SEÇİMİ (ÇOKLU SEÇİM YAPABİLİRSİNİZ)
                    </div>

                    {availableMonths.map(ym => {
                      const isChecked = selectedMonths.includes(ym);
                      const monthVisitCount = facFilteredVisits.filter(v => {
                        const iso = normalizeDateToISO(v.ziyaretTarihi);
                        const vYm = iso && /^\d{4}-\d{2}/.test(iso) ? iso.slice(0, 7) : 'BELIRTILMEDI';
                        return vYm === ym;
                      }).length;

                      return (
                        <div
                          key={ym}
                          onClick={() => toggleMonthSelection(ym)}
                          style={{
                            padding: '0.55rem 0.75rem',
                            borderRadius: '7px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: isChecked ? 'rgba(182, 255, 0, 0.12)' : 'transparent',
                            color: isChecked ? 'var(--accent-lime)' : 'var(--text-main)',
                            fontWeight: isChecked ? 700 : 500,
                            fontSize: '0.82rem',
                            marginBottom: '0.15rem'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>{formatYearMonthTR(ym, currentYearMonth)}</span>
                            <span style={{
                              fontSize: '0.7rem',
                              color: isChecked ? 'var(--accent-lime)' : 'var(--text-muted)',
                              backgroundColor: 'var(--pill-bg)',
                              padding: '0.1rem 0.45rem',
                              borderRadius: '999px',
                              border: '1px solid var(--border-subtle)'
                            }}>
                              {monthVisitCount}
                            </span>
                          </div>

                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '4px',
                            border: isChecked ? '1px solid var(--accent-lime)' : '1px solid var(--border-color)',
                            backgroundColor: isChecked ? 'var(--accent-lime)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            {isChecked && <Check size={13} color="#051014" strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ÇOKLU SEÇİMLİ İL FİLTRESİ */}
              <div ref={cityDropdownRef} style={{ position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    İL:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCityDropdown(prev => !prev);
                      setShowMonthDropdown(false);
                    }}
                    className="form-control"
                    style={{
                      minWidth: '180px',
                      padding: '0.45rem 0.75rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      borderColor: selectedCities.length > 0 ? 'var(--primary-color)' : 'var(--border-color)'
                    }}
                  >
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontSize: '0.83rem',
                      fontWeight: 600,
                      color: selectedCities.length > 0 ? 'var(--primary-color)' : 'var(--text-main)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '150px'
                    }}>
                      <MapPin size={14} color="var(--primary-color)" style={{ flexShrink: 0 }} />
                      {selectedCities.length === 0
                        ? 'TÜM İLLER'
                        : selectedCities.length === 1
                          ? selectedCities[0]
                          : `${selectedCities.length} İl Seçili`}
                    </span>
                    <ChevronDown size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  </button>
                </div>

                {showCityDropdown && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '0.4rem',
                    width: '260px',
                    maxHeight: '340px',
                    overflowY: 'auto',
                    backgroundColor: 'var(--dropdown-bg)',
                    border: '1px solid var(--primary-color)',
                    borderRadius: '10px',
                    boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
                    zIndex: 120,
                    padding: '0.45rem'
                  }}>
                    {/* TÜM İLLER SEÇENEĞİ */}
                    <div
                      onClick={selectAllCities}
                      style={{
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: selectedCities.length === 0 ? 'rgba(0, 210, 255, 0.16)' : 'transparent',
                        color: selectedCities.length === 0 ? 'var(--primary-color)' : 'var(--text-main)',
                        fontWeight: 700,
                        fontSize: '0.83rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        marginBottom: '0.3rem'
                      }}
                    >
                      <span>TÜM İLLER</span>
                      <div style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '4px',
                        border: selectedCities.length === 0 ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                        backgroundColor: selectedCities.length === 0 ? 'var(--primary-color)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {selectedCities.length === 0 && <Check size={13} color="#051014" strokeWidth={3} />}
                      </div>
                    </div>

                    <div style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      letterSpacing: '0.04em'
                    }}>
                      İL SEÇİMİ (ÇOKLU SEÇİM)
                    </div>

                    {registeredCities.map(city => {
                      const isChecked = selectedCities.includes(city);
                      const cityFacCount = facilities.filter(f => f.il === city).length;

                      return (
                        <div
                          key={city}
                          onClick={() => toggleCitySelection(city)}
                          style={{
                            padding: '0.55rem 0.75rem',
                            borderRadius: '7px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: isChecked ? 'rgba(0, 210, 255, 0.12)' : 'transparent',
                            color: isChecked ? 'var(--primary-color)' : 'var(--text-main)',
                            fontWeight: isChecked ? 700 : 500,
                            fontSize: '0.82rem',
                            marginBottom: '0.15rem'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>{city}</span>
                            <span style={{
                              fontSize: '0.7rem',
                              color: isChecked ? 'var(--primary-color)' : 'var(--text-muted)',
                              backgroundColor: 'var(--pill-bg)',
                              padding: '0.1rem 0.45rem',
                              borderRadius: '999px',
                              border: '1px solid var(--border-subtle)'
                            }}>
                              {cityFacCount}
                            </span>
                          </div>

                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '4px',
                            border: isChecked ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                            backgroundColor: isChecked ? 'var(--primary-color)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            {isChecked && <Check size={13} color="#051014" strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* FİLTRELERİ TEMİZLE BUTONU */}
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setSelectedCities([]);
                  setSelectedMonths([]);
                  setSelectedCategories([]);
                  setShowMonthDropdown(false);
                  setShowCityDropdown(false);
                }}
                style={{
                  padding: '0.45rem 0.85rem',
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                  opacity: (selectedCities.length > 0 || selectedMonths.length > 0 || selectedCategories.length > 0) ? 1 : 0.65,
                  borderColor: (selectedCities.length > 0 || selectedMonths.length > 0 || selectedCategories.length > 0) ? 'var(--primary-color)' : undefined,
                  color: (selectedCities.length > 0 || selectedMonths.length > 0 || selectedCategories.length > 0) ? 'var(--primary-color)' : undefined
                }}
                title="Tüm filtreleri (Zaman, İl, Kategori) sıfırla"
              >
                <RotateCcw size={14} />
                Temizle
              </button>
            </div>
          </div>

          {/* KATEGORİ FİLTRESİ PİLL / BUTONLARI */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap',
            marginTop: '0.85rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid var(--border-subtle)'
          }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Tag size={13} color="var(--primary-color)" /> KATEGORİ:
            </span>

            <button
              type="button"
              onClick={selectAllCategories}
              style={{
                padding: '0.3rem 0.7rem',
                borderRadius: '20px',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: selectedCategories.length === 0 ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                backgroundColor: selectedCategories.length === 0 ? 'rgba(0, 210, 255, 0.18)' : 'var(--card-sub-bg)',
                color: selectedCategories.length === 0 ? 'var(--primary-color)' : 'var(--text-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                transition: 'all 0.2s'
              }}
            >
              <span>TÜMÜ</span>
              <span style={{
                backgroundColor: selectedCategories.length === 0 ? 'rgba(0, 210, 255, 0.25)' : 'rgba(0,0,0,0.15)',
                color: selectedCategories.length === 0 ? 'var(--primary-color)' : 'var(--text-muted)',
                padding: '0.05rem 0.45rem',
                borderRadius: '10px',
                fontSize: '0.7rem'
              }}>
                {cityFilteredFacilities.length}
              </span>
            </button>

            {categoryList.map(cat => {
              const isSelected = selectedCategories.includes(cat);
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategorySelection(cat)}
                  style={{
                    padding: '0.3rem 0.7rem',
                    borderRadius: '20px',
                    fontSize: '0.76rem',
                    fontWeight: isSelected ? 700 : 600,
                    cursor: 'pointer',
                    border: isSelected ? '1px solid var(--accent-lime)' : '1px solid var(--border-color)',
                    backgroundColor: isSelected ? 'rgba(182, 255, 0, 0.16)' : 'var(--card-sub-bg)',
                    color: isSelected ? 'var(--accent-lime)' : 'var(--text-main)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    transition: 'all 0.2s'
                  }}
                >
                  <span>{cat}</span>
                  <span style={{
                    backgroundColor: isSelected ? 'rgba(0,0,0,0.3)' : 'var(--pill-bg)',
                    color: isSelected ? 'var(--accent-lime)' : 'var(--text-muted)',
                    padding: '0.05rem 0.45rem',
                    borderRadius: '10px',
                    fontSize: '0.7rem',
                    border: '1px solid var(--border-subtle)'
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="banja-gradient-line" style={{ marginBottom: 0 }}>
            <div className="banja-gradient-fill" style={{ width: `${Math.max(visitCoveragePercent, 8)}%` }} />
          </div>
        </div>
      </div>

      <div className="page-scroll-body">
        {/* 1. GENEL SAHA ÖZETİ (4 KART) */}
        <div style={{ marginBottom: '0.65rem' }}>
          <span className="section-label" style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700 }}>
            GENEL SAHA & ZİYARET ÖZETİ
          </span>
        </div>
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--primary-color)' }}>
            {renderCardHeader('KAYITLI TESİS SAYISI', 'KAYITLI_TESIS')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value">{kayitliTesisSayisi}</span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #38bdf8' }}>
            {renderCardHeader('ZİYARET EDİLEN TESİS SAYISI', 'ZIYARET_EDILEN_TESIS')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: '#38bdf8' }}>{ziyaretEdilenTesisSayisi}</span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-lime)' }}>
            {renderCardHeader('BU AY YAPILAN ZİYARET SAYISI', 'BU_AY_ZIYARET')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: 'var(--accent-lime)' }}>{buAyZiyaretSayisi}</span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid var(--primary-color)' }}>
            {renderCardHeader('TOPLAM ZİYARET SAYISI', 'TOPLAM_ZIYARET')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value">{toplamZiyaretSayisi}</span>
            </div>
          </div>
        </div>

        {/* 2. SÖZLEŞMELİ TESİSLER & ANLAŞMA ÖZETİ (4 KART) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', marginTop: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span className="section-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', margin: 0, fontSize: '0.78rem', fontWeight: 700 }}>
            <FileCheck size={15} color="var(--accent-lime)" /> SÖZLEŞMELİ TESİSLER & ANLAŞMA TAKİBİ
          </span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.2rem 0.65rem', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            onClick={() => navigate('/contracts')}
          >
            <span>Sözleşmeler Menüsü</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-lime)' }}>
            {renderCardHeader('TOPLAM SÖZLEŞMELİ TESİS', 'SOZLESMELI_TESIS')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: 'var(--accent-lime)' }}>{allTimeContractFacilityIds.size}</span>
              <span className="stat-subtext">
                ({facFilteredContracts.length} Sözleşme - All Time)
              </span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #00d2ff' }}>
            {renderCardHeader(selectedMonths.length === 0 ? 'İMZALANAN SÖZLEŞME (ALL TIME)' : 'DÖNEMDE İMZALANAN SÖZLEŞME', 'DONEM_SOZLESMELER')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: '#00d2ff' }}>{filteredContracts.length}</span>
              {filteredContracts.length > 0 && (
                <span className="stat-subtext">
                  ({periodContractFacilityIds.size} Tesis)
                </span>
              )}
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #38bdf8' }}>
            {renderCardHeader('BU AY İMZALANAN SÖZLEŞME', 'BU_AY_SOZLESMELER')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: '#38bdf8' }}>{thisMonthContracts.length}</span>
              {thisMonthContracts.length > 0 && (
                <span className="stat-subtext">
                  ({new Set(thisMonthContracts.map(c => c.facilityId || c.tesisAdi)).size} Tesis)
                </span>
              )}
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #f59e0b' }}>
            {renderCardHeader('AKTİF / YÜRÜRLÜKTEKİ SÖZLEŞME', 'AKTIF_SOZLESMELER')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: '#f59e0b' }}>{activeContracts.length}</span>
              <span className="stat-subtext">
                ({activeContractFacilityIds.size} Tesis)
              </span>
            </div>
          </div>
        </div>

        {/* 3. GÖRÜŞME TÜRLERİ (5 KART) */}
        <div style={{ marginBottom: '0.65rem', marginTop: '0.4rem' }}>
          <span className="section-label" style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700 }}>
            GÖRÜŞME TÜRLERİ ÖZETİ
          </span>
        </div>
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
          {GORUSME_TURU_CARDS.map(card => (
            <div key={card.key} className="stat-card" style={{ borderLeft: `3px solid ${card.color}` }}>
              {renderCardHeader(card.label, card.key)}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: card.color }}>{card.count}</span>
                {card.count > 0 && (
                  <span className="stat-subtext">
                    ({card.facilityCount} Tesis)
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 4. KORT TÜRLERİ (4 KART) */}
        <div style={{ marginBottom: '0.65rem', marginTop: '0.4rem' }}>
          <span className="section-label" style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700 }}>
            KORT TÜRÜ BULUNAN TESİSLER
          </span>
        </div>
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="stat-card" style={{ borderLeft: '3px solid #00d2ff' }}>
            {renderCardHeader('AÇIK KORTU OLAN TESİS SAYISI', 'ACIK_KORT')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value">{acikKortluTesisSayisi}</span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #38bdf8' }}>
            {renderCardHeader('KAPALI KORTU OLAN TESİS SAYISI', 'KAPALI_KORT')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value">{kapaliKortluTesisSayisi}</span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-lime)' }}>
            {renderCardHeader('DOUBLE KORTU OLAN TESİS', 'DOUBLE_KORT')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value">{doubleKortluTesisSayisi}</span>
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #a78bfa' }}>
            {renderCardHeader('SİNGLE KORTU OLAN TESİS', 'SINGLE_KORT')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value">{singleKortluTesisSayisi}</span>
            </div>
          </div>
        </div>

        {/* TEKLİF & SÖZLEŞME SÜREÇLERİ */}
        <div style={{ marginBottom: '0.65rem', marginTop: '0.4rem' }}>
          <span className="section-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', margin: 0, fontSize: '0.78rem', fontWeight: 700 }}>
            <FileText size={15} color="#00d2ff" /> TEKLİF & SÖZLEŞME SÜREÇLERİ
          </span>
        </div>

        {/* ANA AŞAMALAR: GENEL GÖRÜŞME, TEKLİF, SÖZLEŞME (3 KART) */}
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '0.75rem' }}>
          <div className="stat-card" style={{ borderLeft: '3px solid #38bdf8' }}>
            {renderCardHeader('GENEL GÖRÜŞME YAPILAN TESİS SAYISI', 'ASAMA_GENEL_GORUSME')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: '#38bdf8' }}>
                {getPipelineFacilityCount(surecVisitsMap.genel)}
              </span>
              {getPipelineFacilityCount(surecVisitsMap.genel) > 0 && (
                <span className="stat-subtext">Tesis</span>
              )}
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid #00d2ff' }}>
            {renderCardHeader('TEKLİF AŞAMASINDAKİ TESİS SAYISI', 'ASAMA_TEKLIF')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: '#00d2ff' }}>
                {getPipelineFacilityCount(surecVisitsMap.teklif)}
              </span>
              {getPipelineFacilityCount(surecVisitsMap.teklif) > 0 && (
                <span className="stat-subtext">Tesis</span>
              )}
            </div>
          </div>

          <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-lime)' }}>
            {renderCardHeader('SÖZLEŞME AŞAMASINDAKİ TESİS SAYISI', 'ASAMA_SOZLESME')}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
              <span className="stat-value" style={{ color: 'var(--accent-lime)' }}>
                {getPipelineFacilityCount(surecVisitsMap.sozlesme)}
              </span>
              {getPipelineFacilityCount(surecVisitsMap.sozlesme) > 0 && (
                <span className="stat-subtext">Tesis</span>
              )}
            </div>
          </div>
        </div>

        {/* 1. TEKLİF SÜRECİ */}
        <div className="dashboard-card" style={{ marginBottom: '0.75rem', padding: '0.85rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary-color)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              📋 TEKLİF SÜRECİ
            </span>
          </div>

          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 0 }}>
            {/* Teklif Verildi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #00d2ff' }}>
              {renderCardHeader('TEKLİF VERİLDİ', 'PIPE_TEKLIF_VERILDI')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#00d2ff' }}>
                  {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF VERİLDİ'])}
                </span>
                {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF VERİLDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Teklif İnceleniyor */}
            <div className="stat-card" style={{ borderLeft: '3px solid #38bdf8' }}>
              {renderCardHeader('TEKLİF İNCELENİYOR', 'PIPE_TEKLIF_INCELENIYOR')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#38bdf8' }}>
                  {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF İNCELENİYOR'])}
                </span>
                {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF İNCELENİYOR']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Teklif Revize İstendi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #f59e0b' }}>
              {renderCardHeader('TEKLİF REVİZE İSTENDİ', 'PIPE_TEKLIF_REVIZE')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#f59e0b' }}>
                  {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF REVİZE İSTENDİ'])}
                </span>
                {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF REVİZE İSTENDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Teklif Kabul Edildi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #10b981' }}>
              {renderCardHeader('TEKLİF KABUL EDİLDİ', 'PIPE_TEKLIF_KABUL')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#10b981' }}>
                  {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF KABUL EDİLDİ'])}
                </span>
                {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF KABUL EDİLDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Teklif Kabul Edilmedi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #ef4444' }}>
              {renderCardHeader('TEKLİF KABUL EDİLMEDİ', 'PIPE_TEKLIF_RED')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#ef4444' }}>
                  {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF KABUL EDİLMEDİ'])}
                </span>
                {getPipelineFacilityCount(teklifSurecleriMap['TEKLİF KABUL EDİLMEDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. SÖZLEŞME SÜRECİ */}
        <div className="dashboard-card" style={{ marginBottom: 0, padding: '0.85rem 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-lime)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              📑 SÖZLEŞME SÜRECİ
            </span>
          </div>

          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: 0 }}>
            {/* Sözleşme Gönderildi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #38bdf8' }}>
              {renderCardHeader('SÖZLEŞME GÖNDERİLDİ', 'PIPE_SOZLESME_GONDERILDI')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#38bdf8' }}>
                  {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME GÖNDERİLDİ'])}
                </span>
                {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME GÖNDERİLDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Sözleşme İnceleniyor */}
            <div className="stat-card" style={{ borderLeft: '3px solid #00d2ff' }}>
              {renderCardHeader('SÖZLEŞME İNCELENİYOR', 'PIPE_SOZLESME_INCELENIYOR')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#00d2ff' }}>
                  {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME İNCELENİYOR'])}
                </span>
                {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME İNCELENİYOR']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Sözleşme Revize İstendi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #f59e0b' }}>
              {renderCardHeader('SÖZLEŞME REVİZE İSTENDİ', 'PIPE_SOZLESME_REVIZE')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#f59e0b' }}>
                  {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME REVİZE İSTENDİ'])}
                </span>
                {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME REVİZE İSTENDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Sözleşme İmzalandı */}
            <div className="stat-card" style={{ borderLeft: '3px solid var(--accent-lime)' }}>
              {renderCardHeader('SÖZLEŞME İMZALANDI', 'PIPE_SOZLESME_IMZALANDI')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: 'var(--accent-lime)' }}>
                  {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME İMZALANDI'])}
                </span>
                {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME İMZALANDI']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>

            {/* Sözleşme Kabul Edilmedi */}
            <div className="stat-card" style={{ borderLeft: '3px solid #ef4444' }}>
              {renderCardHeader('SÖZLEŞME KABUL EDİLMEDİ', 'PIPE_SOZLESME_RED')}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.55rem', marginTop: 'auto' }}>
                <span className="stat-value" style={{ color: '#ef4444' }}>
                  {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME KABUL EDİLMEDİ'])}
                </span>
                {getPipelineFacilityCount(sozlesmeSurecleriMap['SÖZLEŞME KABUL EDİLMEDİ']) > 0 && (
                  <span className="stat-subtext">Tesis</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 10. SIK ETKİLEŞİME GİRİLEN TESİSLER BÖLÜMÜ */}
        <div className="dashboard-card" style={{ marginTop: '1.25rem', marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <span className="section-label" style={{ marginBottom: '0.2rem' }}>ETKİLEŞİM ANALİZİ</span>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Flame size={18} color="#ff7b00" /> SIK ETKİLEŞİME GİRİLEN TESİSLER (SON 1 AYDA EN ÇOK GİDİLENLER)
              </h3>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {selectedMonths.length > 0
                ? 'Filtrelenen döneme göre en çok ziyaret edilen ilk 10 tesis'
                : 'Ziyaret listesine göre son 1 ayda (son 30 gün) en çok gidilen ilk 10 tesis'}
            </span>
          </div>

          {topInteractedFacilities.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Seçilen filtrelere uygun görüşme yapılan tesis bulunmuyor.
            </div>
          ) : (
            <div className="table-container" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', whiteSpace: 'normal', tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th style={{ width: '6%', padding: '0.65rem 0.5rem', fontSize: '0.75rem', textAlign: 'center' }}>SIRA</th>
                    <th style={{ width: '27%', padding: '0.65rem 0.6rem', fontSize: '0.75rem' }}>TESİS ADI</th>
                    <th style={{ width: '14%', padding: '0.65rem 0.5rem', fontSize: '0.75rem' }}>İL / İLÇE</th>
                    <th style={{ width: '10%', padding: '0.65rem 0.5rem', fontSize: '0.75rem', textAlign: 'center' }}>KATEGORİ</th>
                    <th style={{ width: '13%', padding: '0.65rem 0.5rem', fontSize: '0.75rem', textAlign: 'center' }}>
                      {selectedMonths.length > 0 ? 'DÖNEM GÖRÜŞME' : 'SON 1 AY GÖRÜŞME'}
                    </th>
                    <th style={{ width: '13%', padding: '0.65rem 0.5rem', fontSize: '0.75rem' }}>SON GÖRÜŞME</th>
                    <th style={{ width: '17%', padding: '0.65rem 0.5rem', fontSize: '0.75rem' }}>SON DURUM</th>
                  </tr>
                </thead>
                <tbody>
                  {topInteractedFacilities.map((item, idx) => {
                    const fac = item.facility;
                    const latest = item.latestVisit;
                    return (
                      <tr key={fac.id}>
                        <td style={{ textAlign: 'center', padding: '0.65rem 0.5rem' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            fontWeight: 800,
                            fontSize: '0.75rem',
                            backgroundColor: idx === 0 ? 'rgba(255, 184, 0, 0.2)' : idx === 1 ? 'rgba(0, 210, 255, 0.2)' : idx === 2 ? 'rgba(182, 255, 0, 0.2)' : 'var(--card-sub-bg)',
                            color: idx === 0 ? '#ffb800' : idx === 1 ? '#00d2ff' : idx === 2 ? 'var(--accent-lime)' : 'var(--text-muted)',
                            border: idx === 0 ? '1px solid #ffb800' : idx === 1 ? '1px solid #00d2ff' : idx === 2 ? '1px solid var(--accent-lime)' : '1px solid var(--border-color)'
                          }}>
                            #{idx + 1}
                          </span>
                        </td>
                        <td style={{ padding: '0.65rem 0.6rem' }}>
                          <div style={{ fontWeight: 700, color: 'var(--primary-color)', fontSize: '0.84rem' }}>
                            {fac.tesis}
                          </div>
                          {fac.kapsamDurumu && (
                            <span
                              className={`badge ${fac.kapsamDurumu === 'KAPSAM DAHİLİNDE' ? 'badge-success' : 'badge-danger'}`}
                              style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem', marginTop: '0.2rem', display: 'inline-block' }}
                            >
                              {fac.kapsamDurumu}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.65rem 0.5rem', fontSize: '0.8rem' }}>
                          {fac.il || '-'}{fac.ilce ? ` / ${fac.ilce}` : ''}
                        </td>
                        <td style={{ padding: '0.65rem 0.5rem', textAlign: 'center' }}>
                          <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>
                            {normalizeKategori(fac.kategori) || 'Belirtilmedi'}
                          </span>
                        </td>
                        <td style={{ padding: '0.65rem 0.5rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.15rem' }}>
                            <span className="badge badge-success" style={{ fontSize: '0.78rem', fontWeight: 700, padding: '0.2rem 0.6rem' }}>
                              {selectedMonths.length > 0
                                ? `${item.periodCount} Görüşme`
                                : item.lastMonthCount > 0
                                  ? `${item.lastMonthCount} Görüşme`
                                  : `${item.totalCount} Görüşme`}
                            </span>
                            {selectedMonths.length === 0 && item.lastMonthCount > 0 && item.totalCount > item.lastMonthCount && (
                              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                Toplam: {item.totalCount}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '0.65rem 0.5rem', fontSize: '0.8rem' }}>
                          <div>{latest ? formatDateDisplay(latest.ziyaretTarihi) : '-'}</div>
                          {latest?.ziyaretEden && (
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                              {latest.ziyaretEden}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '0.65rem 0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                            {latest?.surecDurumu || latest?.ziyaretSonucu ? (
                              <span
                                className="badge"
                                style={{
                                  fontSize: '0.68rem',
                                  whiteSpace: 'normal',
                                  textAlign: 'center',
                                  backgroundColor: (latest.surecDurumu || latest.ziyaretSonucu).includes('REVİZE') ? 'rgba(245, 158, 11, 0.2)' : (latest.surecDurumu || latest.ziyaretSonucu).includes('KABUL') || (latest.surecDurumu || latest.ziyaretSonucu).includes('İMZALANDI') ? 'rgba(16, 185, 129, 0.2)' : (latest.surecDurumu || latest.ziyaretSonucu).includes('RED') || (latest.surecDurumu || latest.ziyaretSonucu).includes('OLUMSUZ') ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0, 210, 255, 0.2)',
                                  color: (latest.surecDurumu || latest.ziyaretSonucu).includes('REVİZE') ? '#f59e0b' : (latest.surecDurumu || latest.ziyaretSonucu).includes('KABUL') || (latest.surecDurumu || latest.ziyaretSonucu).includes('İMZALANDI') ? '#10b981' : (latest.surecDurumu || latest.ziyaretSonucu).includes('RED') || (latest.surecDurumu || latest.ziyaretSonucu).includes('OLUMSUZ') ? '#ef4444' : '#00d2ff',
                                  border: '1px solid currentColor'
                                }}
                              >
                                {latest.surecDurumu || latest.ziyaretSonucu}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>-</span>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', flexShrink: 0 }}
                              onClick={() => navigate('/facility-report', { state: { selectedFacilityId: fac.id } })}
                              title="Tesis Raporuna Git"
                            >
                              <ExternalLink size={11} /> Rapor
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detaylı Liste Popup Penceresi (Modal) */}
      {activeModal && (
        <div
          onClick={() => setActiveModalKey(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(5, 12, 16, 0.78)',
            backdropFilter: 'blur(4px)',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '96%',
              maxWidth: '1180px',
              maxHeight: '85vh',
              backgroundColor: 'var(--card-bg)',
              border: '1px solid var(--primary-color)',
              borderRadius: '14px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            {/* Modal Üst Başlık ve Sağ Köşede X Butonu */}
            <div style={{
              padding: '1rem 1.35rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem'
            }}>
              <div>
                <span className="section-label" style={{ marginBottom: '0.15rem' }}>
                  {getFilterSummaryText()}
                </span>
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                  {activeModal.type === 'visit'
                    ? `${activeModal.title} (${groupVisitsByFacility(activeModal.items).length} Tesis / ${activeModal.items.length} Görüşme)`
                    : activeModal.type === 'contract'
                      ? `${activeModal.title} (${new Set(activeModal.items.map(c => c.facilityId || c.tesisAdi)).size} Tesis / ${activeModal.items.length} Sözleşme)`
                      : `${activeModal.title} (${activeModal.items.length})`}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveModalKey(null)}
                style={{
                  background: 'var(--btn-outline-bg)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
                title="Kapat"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal İçerik Tablosu (Sağa sola scroll olmadan tam sığan görünüm) */}
            <div style={{ padding: '1rem 1.25rem', overflowY: 'auto', overflowX: 'hidden', flex: 1 }}>
              {activeModal.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                  Bu karta ait listelenecek kayıt bulunmuyor.
                </div>
              ) : activeModal.type === 'facility' ? (
                <div className="table-container" style={{ overflowX: 'hidden' }}>
                  <table style={{ width: '100%', whiteSpace: 'normal', tableLayout: 'fixed' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '26%', padding: '0.65rem 0.6rem', fontSize: '0.76rem' }}>TESİS ADI</th>
                        <th style={{ width: '11%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>İL</th>
                        <th style={{ width: '13%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>İLÇE / BÖLGE</th>
                        <th style={{ width: '13%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>TESİS TÜRÜ</th>
                        <th style={{ width: '6%', padding: '0.65rem 0.35rem', fontSize: '0.74rem', textAlign: 'center' }}>AÇIK</th>
                        <th style={{ width: '6%', padding: '0.65rem 0.35rem', fontSize: '0.74rem', textAlign: 'center' }}>KAPALI</th>
                        <th style={{ width: '6%', padding: '0.65rem 0.35rem', fontSize: '0.74rem', textAlign: 'center' }}>DBL</th>
                        <th style={{ width: '6%', padding: '0.65rem 0.35rem', fontSize: '0.74rem', textAlign: 'center' }}>SNG</th>
                        <th style={{ width: '6%', padding: '0.65rem 0.35rem', fontSize: '0.74rem', textAlign: 'center' }}>TOPLAM</th>
                        <th style={{ width: '7%', padding: '0.65rem 0.4rem', fontSize: '0.76rem', textAlign: 'right' }}>DETAY</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeModal.items.map(f => (
                        <tr key={f.id}>
                          <td style={{ fontWeight: 700, color: 'var(--primary-color)', padding: '0.6rem', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                            <div>{f.tesis}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                              {normalizeKategori(f.kategori) && (
                                <span className="badge badge-neutral" style={{ fontSize: '0.67rem', padding: '0.12rem 0.45rem' }}>
                                  {normalizeKategori(f.kategori)}
                                </span>
                              )}
                              {f.kapsamDurumu && (
                                <span
                                  className={`badge ${f.kapsamDurumu === 'KAPSAM DAHİLİNDE' ? 'badge-success' : 'badge-danger'}`}
                                  style={{ fontSize: '0.67rem', padding: '0.12rem 0.45rem' }}
                                >
                                  {f.kapsamDurumu}
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>{f.il || '-'}</td>
                          <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem', wordBreak: 'break-word' }}>{f.ilce || '-'}</td>
                          <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.78rem' }}>{f.tesisTuru || '-'}</td>
                          <td style={{ padding: '0.6rem 0.35rem', fontSize: '0.82rem', textAlign: 'center' }}>{f.acikKort || 0}</td>
                          <td style={{ padding: '0.6rem 0.35rem', fontSize: '0.82rem', textAlign: 'center' }}>{f.kapaliKort || 0}</td>
                          <td style={{ padding: '0.6rem 0.35rem', fontSize: '0.82rem', textAlign: 'center' }}>{f.doubleKort || 0}</td>
                          <td style={{ padding: '0.6rem 0.35rem', fontSize: '0.82rem', textAlign: 'center' }}>{f.singleKort || 0}</td>
                          <td style={{ fontWeight: 700, color: 'var(--accent-lime)', padding: '0.6rem 0.35rem', fontSize: '0.84rem', textAlign: 'center' }}>
                            {getEffectiveToplamKort(f)}
                          </td>
                          <td style={{ padding: '0.6rem 0.4rem', textAlign: 'right' }}>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                              onClick={() => navigate('/facility-report', { state: { selectedFacilityId: f.id } })}
                            >
                              <ExternalLink size={12} /> Rapor
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : activeModal.type === 'visited_facility' ? (
                <div className="table-container" style={{ overflowX: 'hidden' }}>
                  <table style={{ width: '100%', whiteSpace: 'normal', tableLayout: 'fixed' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '28%', padding: '0.65rem 0.6rem', fontSize: '0.76rem' }}>TESİS ADI</th>
                        <th style={{ width: '12%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>İL</th>
                        <th style={{ width: '14%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>İLÇE / BÖLGE</th>
                        <th style={{ width: '10%', padding: '0.65rem 0.5rem', fontSize: '0.76rem', textAlign: 'center' }}>ZİYARET</th>
                        <th style={{ width: '13%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>SON TARİH</th>
                        <th style={{ width: '15%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>SON SONUÇ</th>
                        <th style={{ width: '8%', padding: '0.65rem 0.4rem', fontSize: '0.76rem', textAlign: 'right' }}>DETAY</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeModal.items.map(f => {
                        const facVisits = sortVisitsLatestFirst(
                          filteredVisits.filter(v => isVisitForFacility(v, f))
                        );
                        const latest = facVisits[0] || {};
                        return (
                          <tr key={f.id}>
                            <td style={{ fontWeight: 700, color: 'var(--primary-color)', padding: '0.6rem', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                            <div>{f.tesis}</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                              {normalizeKategori(f.kategori) && (
                                <span className="badge badge-neutral" style={{ fontSize: '0.67rem', padding: '0.12rem 0.45rem' }}>
                                  {normalizeKategori(f.kategori)}
                                </span>
                              )}
                              {f.kapsamDurumu && (
                                <span
                                  className={`badge ${f.kapsamDurumu === 'KAPSAM DAHİLİNDE' ? 'badge-success' : 'badge-danger'}`}
                                  style={{ fontSize: '0.67rem', padding: '0.12rem 0.45rem' }}
                                >
                                  {f.kapsamDurumu}
                                </span>
                              )}
                            </div>
                          </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>{f.il || '-'}</td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem', wordBreak: 'break-word' }}>{f.ilce || '-'}</td>
                            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center' }}>
                              <span className="badge badge-success">{facVisits.length}</span>
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>{formatDateDisplay(latest.ziyaretTarihi)}</td>
                            <td style={{ padding: '0.6rem 0.5rem' }}>
                              {latest.ziyaretSonucu ? (
                                <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>{latest.ziyaretSonucu}</span>
                              ) : '-'}
                            </td>
                            <td style={{ padding: '0.6rem 0.4rem', textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                                onClick={() => navigate('/facility-report', { state: { selectedFacilityId: f.id } })}
                              >
                                <ExternalLink size={12} /> Rapor
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : activeModal.type === 'contract' ? (
                <div className="table-container" style={{ overflowX: 'hidden' }}>
                  <table style={{ width: '100%', whiteSpace: 'normal', tableLayout: 'fixed' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '24%', padding: '0.65rem 0.6rem', fontSize: '0.76rem' }}>TESİS ADI</th>
                        <th style={{ width: '11%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>İL / İLÇE</th>
                        <th style={{ width: '10%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>İMZA TARİHİ</th>
                        <th style={{ width: '10%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>BAŞLANGIÇ</th>
                        <th style={{ width: '10%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>BİTİŞ</th>
                        <th style={{ width: '13%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>DURUM</th>
                        <th style={{ width: '11%', padding: '0.65rem 0.5rem', fontSize: '0.76rem' }}>BEDEL / MODEL</th>
                        <th style={{ width: '11%', padding: '0.65rem 0.4rem', fontSize: '0.76rem', textAlign: 'right' }}>İŞLEM</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeModal.items.map(c => {
                        const fac = facilities.find(f => f.id === c.facilityId || (f.tesis && f.tesis.toLocaleLowerCase('tr-TR') === (c.tesisAdi || '').toLocaleLowerCase('tr-TR')));
                        
                        let remainingDays = null;
                        if (c.bitisTarihi) {
                          const now = new Date();
                          now.setHours(0,0,0,0);
                          const end = new Date(c.bitisTarihi);
                          end.setHours(0,0,0,0);
                          remainingDays = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                        }

                        let statusColor = 'var(--accent-lime)';
                        let statusText = c.durum || 'AKTİF';
                        if (c.durum === 'FESHEDİLDİ') {
                          statusColor = '#94a3b8';
                        } else if (remainingDays !== null && remainingDays < 0) {
                          statusColor = 'var(--danger)';
                          statusText = 'Süresi Doldu';
                        } else if (remainingDays !== null && remainingDays <= 30) {
                          statusColor = '#f59e0b';
                          statusText = `${remainingDays} Gün Kaldı`;
                        } else if (remainingDays !== null) {
                          statusText = `${remainingDays} Gün Kaldı`;
                        }

                        return (
                          <tr key={c.id}>
                            <td style={{ fontWeight: 700, color: 'var(--primary-color)', padding: '0.6rem', fontSize: '0.82rem', wordBreak: 'break-word' }}>
                              <div>{c.tesisAdi}</div>
                              {c.yetkiliKisi && (
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                                  Yetkili: {c.yetkiliKisi} {c.telefon ? `(${c.telefon})` : ''}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>
                              {fac ? `${fac.il || '-'}${fac.ilce ? ` / ${fac.ilce}` : ''}` : '-'}
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>
                              {formatDateDisplay(c.sozlesmeTarihi)}
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>
                              {formatDateDisplay(c.baslangicTarihi)}
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem' }}>
                              {formatDateDisplay(c.bitisTarihi)}
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem' }}>
                              <span
                                className="badge"
                                style={{
                                  backgroundColor: `${statusColor}22`,
                                  color: statusColor,
                                  border: `1px solid ${statusColor}66`,
                                  fontSize: '0.72rem',
                                  fontWeight: 700
                                }}
                              >
                                {statusText}
                              </span>
                            </td>
                            <td style={{ padding: '0.6rem 0.5rem', fontSize: '0.8rem', fontWeight: 600 }}>
                              {c.sozlesmeBedeli || '-'}
                            </td>
                            <td style={{ padding: '0.6rem 0.4rem', textAlign: 'right' }}>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
                                onClick={() => {
                                  setActiveModalKey(null);
                                  navigate('/contracts');
                                }}
                                title="Sözleşmeler Menüsünde İncele"
                              >
                                <ExternalLink size={12} /> Sözleşme
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {groupVisitsByFacility(activeModal.items).map((group, groupIdx) => (
                    <div
                      key={group.key}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderLeft: '3px solid var(--primary-color)',
                        borderRadius: '10px',
                        backgroundColor: 'var(--card-sub-bg)',
                        overflow: 'hidden'
                      }}
                    >
                      {/* Tesis Grup Başlığı */}
                      <div style={{
                        padding: '0.7rem 1rem',
                        backgroundColor: 'var(--th-bg)',
                        borderBottom: '1px solid var(--border-color)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: 'var(--text-muted)',
                            backgroundColor: 'var(--pill-bg)',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)'
                          }}>
                            #{groupIdx + 1}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--primary-color)' }}>
                            {group.tesisAdi}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            ({group.il}{group.ilce ? ` / ${group.ilce}` : ''})
                          </span>
                          {group.facility && normalizeKategori(group.facility.kategori) && (
                            <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                              {normalizeKategori(group.facility.kategori)}
                            </span>
                          )}
                          <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>
                            {group.visits.length} Görüşme
                          </span>
                        </div>

                        {group.facility && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                            onClick={() => navigate('/facility-report', { state: { selectedFacilityId: group.facility.id } })}
                          >
                            <ExternalLink size={12} /> Tesis Raporu
                          </button>
                        )}
                      </div>

                      {/* Tesise Ait Yapılan Görüşmeler Tablosu */}
                      <table style={{ width: '100%', whiteSpace: 'normal', tableLayout: 'fixed' }}>
                        <thead>
                          <tr>
                            <th style={{ width: '12%', padding: '0.5rem 0.75rem', fontSize: '0.73rem' }}>TARİH</th>
                            <th style={{ width: '11%', padding: '0.5rem 0.5rem', fontSize: '0.73rem' }}>EKİP</th>
                            <th style={{ width: '14%', padding: '0.5rem 0.5rem', fontSize: '0.73rem' }}>SEBEP / ŞEKİL</th>
                            <th style={{ width: '16%', padding: '0.5rem 0.5rem', fontSize: '0.73rem' }}>KONTAK KİŞİ</th>
                            <th style={{ width: '18%', padding: '0.5rem 0.5rem', fontSize: '0.73rem' }}>SONUÇ</th>
                            <th style={{ width: '29%', padding: '0.5rem 0.75rem', fontSize: '0.73rem' }}>AÇIKLAMA</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.visits.map(v => (
                            <tr key={v.id}>
                              <td style={{ padding: '0.55rem 0.75rem', fontSize: '0.8rem', fontWeight: 600 }}>
                                {formatDateDisplay(v.ziyaretTarihi)}
                              </td>
                              <td style={{ padding: '0.55rem 0.5rem' }}>
                                <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>{v.ziyaretEden || '-'}</span>
                              </td>
                              <td style={{ padding: '0.55rem 0.5rem', fontSize: '0.78rem' }}>
                                {[v.ziyaretSebebi, v.gorusmeSekli].filter(Boolean).join(' / ') || '-'}
                              </td>
                              <td style={{ padding: '0.55rem 0.5rem', fontSize: '0.79rem', wordBreak: 'break-word' }}>
                                {v.kontakKisi || '-'}
                                {v.kontakUnvan ? <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}> ({v.kontakUnvan})</span> : ''}
                              </td>
                              <td style={{ padding: '0.55rem 0.5rem' }}>
                                {v.ziyaretSonucu ? (
                                  <span className={`badge ${v.ziyaretSonucu === 'TEKLİF VERİLDİ' ? 'badge-success' : v.ziyaretSonucu === 'OLUMSUZ' ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '0.68rem', whiteSpace: 'normal', textAlign: 'center', display: 'inline-block' }}>
                                    {v.ziyaretSonucu}
                                  </span>
                                ) : null}
                                {v.surecDurumu ? (
                                  <span
                                    className="badge"
                                    style={{
                                      fontSize: '0.67rem',
                                      marginTop: '0.2rem',
                                      display: 'inline-block',
                                      whiteSpace: 'normal',
                                      textAlign: 'center',
                                      backgroundColor: v.surecDurumu.includes('REVİZE') ? 'rgba(245, 158, 11, 0.18)' : v.surecDurumu.includes('KABUL') || v.surecDurumu.includes('İMZALANDI') ? 'rgba(16, 185, 129, 0.18)' : v.surecDurumu.includes('KABUL EDİLMEDİ') || v.surecDurumu.includes('OLUMSUZ') ? 'rgba(239, 68, 68, 0.18)' : 'rgba(0, 210, 255, 0.18)',
                                      color: v.surecDurumu.includes('REVİZE') ? '#f59e0b' : v.surecDurumu.includes('KABUL') || v.surecDurumu.includes('İMZALANDI') ? '#10b981' : v.surecDurumu.includes('KABUL EDİLMEDİ') || v.surecDurumu.includes('OLUMSUZ') ? '#ef4444' : '#00d2ff',
                                      border: '1px solid currentColor'
                                    }}
                                  >
                                    {v.surecDurumu}
                                  </span>
                                ) : (!v.ziyaretSonucu && '-')}
                              </td>
                              <td style={{ padding: '0.55rem 0.75rem', fontSize: '0.8rem', wordBreak: 'break-word' }}>
                                {v.aciklama || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
