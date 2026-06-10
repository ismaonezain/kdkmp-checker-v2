import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';

const KET_LABEL = {
  L: { text: 'LULUS', color: '#00c853', bg: '#e8f5e9', border: '#a5d6a7' },
  MS: { text: 'MEMENUHI SYARAT', color: '#ff6f00', bg: '#fff8e1', border: '#ffe082' },
  TMS: { text: 'TIDAK MEMENUHI SYARAT', color: '#c62828', bg: '#ffebee', border: '#ef9a9a' },
};

export default function Home() {
  const [db, setDb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchMode, setSearchMode] = useState('kartu'); // 'kartu' | 'nama'
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  // Load data
  useEffect(() => {
    fetch('/data.json')
      .then(r => r.json())
      .then(json => {
        // Build lookup structures
        const kartuMap = new Map();
        const namaIndex = []; // [{normed, idx}]

        json.data.forEach((entry, i) => {
          kartuMap.set(entry[0], i);
          namaIndex.push({ n: entry[1].toUpperCase(), i });
        });

        setDb({ ...json, kartuMap, namaIndex });
        setLoading(false);
      })
      .catch(e => {
        setLoadError('Gagal memuat data. Coba refresh halaman.');
        setLoading(false);
      });
  }, []);

  const doSearch = useCallback((q, mode) => {
    if (!db || !q.trim()) {
      setResults(null);
      return;
    }
    setSearching(true);

    setTimeout(() => {
      const norm = q.trim().toUpperCase();
      let found = [];

      if (mode === 'kartu') {
        const idx = db.kartuMap.get(q.trim());
        if (idx !== undefined) {
          found = [idx];
        }
      } else {
        // Name search - match words
        const words = norm.split(/\s+/).filter(Boolean);
        db.namaIndex.forEach(({ n, i }) => {
          if (words.every(w => n.includes(w))) found.push(i);
        });
        found = found.slice(0, 50); // cap at 50
      }

      setResults(found.map(i => {
        const e = db.data[i];
        return {
          kartu: e[0],
          nama: e[1],
          jabatan: db.jabatan[e[2]],
          keterangan: db.ket[e[3]],
        };
      }));
      setSearching(false);
    }, 10);
  }, [db]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    if (searchMode === 'kartu') {
      doSearch(query, searchMode);
    } else {
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => doSearch(query, searchMode), 300);
    }
  }, [query, searchMode, doSearch]);

  const stats = db ? {
    total: db.data.length,
    L: db.data.filter(e => db.ket[e[3]] === 'L').length,
    MS: db.data.filter(e => db.ket[e[3]] === 'MS').length,
    TMS: db.data.filter(e => db.ket[e[3]] === 'TMS').length,
  } : null;

  return (
    <>
      <Head>
        <title>Cek Hasil Seleksi KDKMP & KNMP 2026</title>
        <meta name="description" content="Cek hasil seleksi KDKMP dan KNMP 2026 berdasarkan nomor kartu ujian atau nama peserta" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </Head>

      <div className="page">
        {/* Header */}
        <header className="header">
          <div className="header-inner">
            <div className="logo-badge">SDM PHTC</div>
            <div className="header-text">
              <h1>Cek Hasil Seleksi</h1>
              <p>KDKMP &amp; KNMP Tahun 2026</p>
            </div>
          </div>
        </header>

        <main className="main">
          {/* Stats */}
          {stats && (
            <div className="stats-row">
              <div className="stat-card total">
                <div className="stat-num">{stats.total.toLocaleString('id')}</div>
                <div className="stat-label">Total Peserta</div>
              </div>
              <div className="stat-card lulus">
                <div className="stat-num">{stats.L.toLocaleString('id')}</div>
                <div className="stat-label">Lulus (L)</div>
              </div>
              <div className="stat-card ms">
                <div className="stat-num">{stats.MS.toLocaleString('id')}</div>
                <div className="stat-label">Memenuhi Syarat (MS)</div>
              </div>
              <div className="stat-card tms">
                <div className="stat-num">{stats.TMS.toLocaleString('id')}</div>
                <div className="stat-label">Tidak Memenuhi Syarat (TMS)</div>
              </div>
            </div>
          )}

          {/* Search Box */}
          <div className="search-card">
            <div className="mode-tabs">
              <button
                className={`mode-tab ${searchMode === 'kartu' ? 'active' : ''}`}
                onClick={() => { setSearchMode('kartu'); setQuery(''); setResults(null); }}
              >
                🎫 Nomor Kartu Ujian
              </button>
              <button
                className={`mode-tab ${searchMode === 'nama' ? 'active' : ''}`}
                onClick={() => { setSearchMode('nama'); setQuery(''); setResults(null); }}
              >
                👤 Nama Peserta
              </button>
            </div>

            <div className="search-box">
              <div className="search-icon">🔍</div>
              <input
                ref={inputRef}
                type="text"
                className="search-input"
                placeholder={
                  loading
                    ? 'Memuat data...'
                    : searchMode === 'kartu'
                    ? 'Masukkan nomor kartu ujian (contoh: P2640758110016496)'
                    : 'Masukkan nama peserta (min. 3 karakter)'
                }
                value={query}
                onChange={e => setQuery(e.target.value)}
                disabled={loading || !!loadError}
                autoComplete="off"
                spellCheck="false"
              />
              {query && (
                <button className="clear-btn" onClick={() => { setQuery(''); setResults(null); inputRef.current?.focus(); }}>
                  ✕
                </button>
              )}
            </div>

            {loading && (
              <div className="loading-bar">
                <div className="loading-fill" />
                <span>Memuat {(4.5).toFixed(1)}MB data peserta...</span>
              </div>
            )}
            {loadError && <div className="error-msg">{loadError}</div>}
          </div>

          {/* Results */}
          <div className="results-area">
            {searching && (
              <div className="searching-msg">Mencari...</div>
            )}

            {!searching && results !== null && results.length === 0 && (
              <div className="not-found">
                <div className="not-found-icon">🔎</div>
                <div className="not-found-title">Data tidak ditemukan</div>
                <div className="not-found-sub">
                  {searchMode === 'kartu'
                    ? 'Nomor kartu ujian tidak terdaftar. Pastikan penulisan sudah benar.'
                    : 'Tidak ada peserta dengan nama tersebut. Coba gunakan kata kunci lebih spesifik.'}
                </div>
              </div>
            )}

            {!searching && results && results.length > 0 && (
              <>
                {searchMode === 'nama' && results.length >= 50 && (
                  <div className="result-hint">Menampilkan 50 hasil teratas. Spesifikasikan nama untuk hasil lebih tepat.</div>
                )}
                <div className="result-list">
                  {results.map((r, i) => {
                    const ket = KET_LABEL[r.keterangan] || KET_LABEL.TMS;
                    return (
                      <div key={i} className="result-card" style={{ '--border-color': ket.border }}>
                        <div className="result-header">
                          <div className="result-nama">{r.nama}</div>
                          <div
                            className="result-badge"
                            style={{ color: ket.color, background: ket.bg, borderColor: ket.border }}
                          >
                            <span className="badge-dot" style={{ background: ket.color }} />
                            {r.keterangan} — {ket.text}
                          </div>
                        </div>
                        <div className="result-meta">
                          <div className="meta-item">
                            <span className="meta-label">Nomor Kartu Ujian</span>
                            <span className="meta-val kartu-val">{r.kartu}</span>
                          </div>
                          <div className="meta-item">
                            <span className="meta-label">Jabatan / Formasi</span>
                            <span className="meta-val">{r.jabatan}</span>
                          </div>
                        </div>
                        {r.keterangan === 'L' && (
                          <div className="congrats">🎉 Selamat! Anda memperoleh alokasi pada formasi tahap awal.</div>
                        )}
                        {r.keterangan === 'MS' && (
                          <div className="ms-note">ℹ️ Memenuhi syarat namun belum memperoleh alokasi. Anda masuk talent pool dan dapat dipertimbangkan pada formasi berikutnya.</div>
                        )}
                        {r.keterangan === 'TMS' && (
                          <div className="tms-note">❌ Tidak memenuhi persyaratan Seleksi Kompetensi Tambahan. Tidak dapat melanjutkan ke tahapan berikutnya.</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Legend */}
          <div className="legend-card">
            <div className="legend-title">Keterangan Status</div>
            <div className="legend-list">
              <div className="legend-item">
                <span className="legend-badge l">L</span>
                <span>Memenuhi persyaratan & memperoleh alokasi formasi tahap awal KDKMP/KNMP</span>
              </div>
              <div className="legend-item">
                <span className="legend-badge ms">MS</span>
                <span>Memenuhi syarat namun belum memperoleh alokasi — masuk talent pool</span>
              </div>
              <div className="legend-item">
                <span className="legend-badge tms">TMS</span>
                <span>Tidak memenuhi persyaratan — tidak dapat melanjutkan ke tahapan berikutnya</span>
              </div>
            </div>
          </div>
        </main>

        <footer className="footer">
          <p>Data resmi dari Lampiran II Nomor 08 Tahun 2026 · Panitia Seleksi Pengadaan SDM PHTC KDKMP dan KNMP 2026</p>
          <p style={{marginTop: '4px', opacity: 0.5, fontSize: '12px'}}>Website ini bukan situs resmi pemerintah. Untuk info resmi kunjungi situs Panselnas.</p>
        </footer>
      </div>

      <style jsx>{`
        .page {
          min-height: 100vh;
          background: #f0f4f8;
          font-family: 'Plus Jakarta Sans', sans-serif;
          color: #1a2332;
        }

        /* Header */
        .header {
          background: linear-gradient(135deg, #1a3a5c 0%, #0d2137 100%);
          color: white;
          padding: 28px 20px 24px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.2);
        }
        .header-inner {
          max-width: 720px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .logo-badge {
          background: #e8b800;
          color: #1a2332;
          font-weight: 800;
          font-size: 11px;
          letter-spacing: 0.08em;
          padding: 6px 10px;
          border-radius: 6px;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .header-text h1 {
          font-size: 22px;
          font-weight: 800;
          line-height: 1.2;
        }
        .header-text p {
          font-size: 13px;
          opacity: 0.75;
          margin-top: 2px;
          font-weight: 500;
        }

        /* Main */
        .main {
          max-width: 720px;
          margin: 0 auto;
          padding: 24px 16px 40px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        /* Stats */
        .stats-row {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 1fr;
          gap: 10px;
        }
        @media (max-width: 500px) {
          .stats-row { grid-template-columns: 1fr 1fr; }
        }
        .stat-card {
          background: white;
          border-radius: 12px;
          padding: 14px 12px;
          text-align: center;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
        }
        .stat-card.lulus { border-top: 3px solid #00c853; }
        .stat-card.ms { border-top: 3px solid #ff6f00; }
        .stat-card.tms { border-top: 3px solid #c62828; }
        .stat-card.total { border-top: 3px solid #1a3a5c; }
        .stat-num {
          font-size: 20px;
          font-weight: 800;
          color: #1a2332;
          line-height: 1;
        }
        .stat-label {
          font-size: 11px;
          color: #64748b;
          margin-top: 4px;
          font-weight: 500;
        }

        /* Search */
        .search-card {
          background: white;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.07);
        }
        .mode-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 16px;
        }
        .mode-tab {
          flex: 1;
          padding: 10px 8px;
          border-radius: 10px;
          border: 2px solid #e2e8f0;
          background: #f8fafc;
          color: #64748b;
          font-family: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
        }
        .mode-tab.active {
          border-color: #1a3a5c;
          background: #1a3a5c;
          color: white;
        }
        .search-box {
          display: flex;
          align-items: center;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          background: #f8fafc;
          overflow: hidden;
          transition: border-color 0.15s;
        }
        .search-box:focus-within {
          border-color: #1a3a5c;
          background: white;
        }
        .search-icon {
          padding: 0 12px;
          font-size: 16px;
          flex-shrink: 0;
        }
        .search-input {
          flex: 1;
          border: none;
          background: transparent;
          padding: 14px 0;
          font-family: inherit;
          font-size: 14px;
          color: #1a2332;
          outline: none;
        }
        .search-input::placeholder { color: #94a3b8; }
        .search-input:disabled { cursor: not-allowed; opacity: 0.5; }
        .clear-btn {
          padding: 0 14px;
          border: none;
          background: transparent;
          color: #94a3b8;
          font-size: 14px;
          cursor: pointer;
          flex-shrink: 0;
        }
        .clear-btn:hover { color: #475569; }

        .loading-bar {
          margin-top: 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12px;
          color: #64748b;
        }
        .loading-fill {
          height: 4px;
          width: 80px;
          background: linear-gradient(90deg, #1a3a5c 0%, #4a9eff 50%, #1a3a5c 100%);
          background-size: 200% 100%;
          border-radius: 2px;
          animation: loadanim 1.2s infinite;
        }
        @keyframes loadanim {
          0% { background-position: 100% 0; }
          100% { background-position: -100% 0; }
        }

        .error-msg {
          margin-top: 12px;
          color: #c62828;
          font-size: 13px;
          background: #ffebee;
          padding: 10px 14px;
          border-radius: 8px;
        }

        /* Results */
        .results-area { display: flex; flex-direction: column; gap: 12px; }
        .searching-msg {
          text-align: center;
          color: #64748b;
          font-size: 14px;
          padding: 24px;
        }
        .not-found {
          background: white;
          border-radius: 16px;
          padding: 32px 20px;
          text-align: center;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
        }
        .not-found-icon { font-size: 36px; margin-bottom: 12px; }
        .not-found-title { font-size: 16px; font-weight: 700; color: #334155; }
        .not-found-sub { font-size: 13px; color: #64748b; margin-top: 6px; line-height: 1.5; }

        .result-hint {
          font-size: 12px;
          color: #64748b;
          background: #f1f5f9;
          padding: 8px 14px;
          border-radius: 8px;
        }

        .result-card {
          background: white;
          border-radius: 14px;
          padding: 18px;
          box-shadow: 0 1px 6px rgba(0,0,0,0.07);
          border-left: 4px solid var(--border-color);
        }
        .result-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 12px;
        }
        .result-nama {
          font-size: 18px;
          font-weight: 800;
          color: #1a2332;
          line-height: 1.2;
        }
        .result-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 700;
          padding: 5px 12px;
          border-radius: 99px;
          border: 1.5px solid;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .badge-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .result-meta {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 10px;
        }
        .meta-item {
          display: flex;
          gap: 8px;
          font-size: 13px;
          align-items: baseline;
        }
        .meta-label {
          color: #94a3b8;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          white-space: nowrap;
          min-width: 120px;
        }
        .meta-val {
          color: #334155;
          font-weight: 500;
        }
        .kartu-val {
          font-family: monospace;
          font-size: 13px;
          background: #f1f5f9;
          padding: 2px 8px;
          border-radius: 4px;
          letter-spacing: 0.03em;
        }

        .congrats {
          font-size: 13px;
          color: #1b5e20;
          background: #e8f5e9;
          padding: 10px 14px;
          border-radius: 8px;
          font-weight: 500;
        }
        .ms-note {
          font-size: 13px;
          color: #e65100;
          background: #fff8e1;
          padding: 10px 14px;
          border-radius: 8px;
          font-weight: 500;
          line-height: 1.5;
        }
        .tms-note {
          font-size: 13px;
          color: #b71c1c;
          background: #ffebee;
          padding: 10px 14px;
          border-radius: 8px;
          font-weight: 500;
        }

        /* Legend */
        .legend-card {
          background: white;
          border-radius: 14px;
          padding: 18px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
        }
        .legend-title {
          font-size: 13px;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          margin-bottom: 12px;
        }
        .legend-list { display: flex; flex-direction: column; gap: 8px; }
        .legend-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 13px;
          color: #475569;
          line-height: 1.4;
        }
        .legend-badge {
          font-size: 11px;
          font-weight: 800;
          padding: 3px 10px;
          border-radius: 99px;
          flex-shrink: 0;
          margin-top: 1px;
        }
        .legend-badge.l { background: #e8f5e9; color: #1b5e20; }
        .legend-badge.ms { background: #fff8e1; color: #e65100; }
        .legend-badge.tms { background: #ffebee; color: #b71c1c; }

        /* Footer */
        .footer {
          text-align: center;
          padding: 24px 16px;
          color: #94a3b8;
          font-size: 12px;
          line-height: 1.6;
        }
      `}</style>
    </>
  );
}
