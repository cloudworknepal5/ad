/**
 * TheEndDainik - Universal PWA Manager (v2.3)
 * Hosted via GitHub + jsDelivr for Blogger.
 * Features:
 * - Dynamic Manifest & Apple Touch Icon
 * - Offline Cache Service Worker (Blob fallback for Blogger)
 * - Bottom-Left Pop-Up -> Sticky Scroll -> Footer Dock (Always Visible)
 * - Remains visible even after app is installed
 */

(function () {
    if (window.PWA_MANAGER) return;

    const PWA_MANAGER = {
        deferredPrompt: null,
        isInstalled: false,
        settings: {
            name: "TheEndDainik",
            shortName: "TheEndDainik",
            themeColor: "#2196f3",
            icon: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj5qu-sIBWgRb0egnVyQr9CCQFRiSDNNUAM6-bd579wCGjRSQty9XDZFWDGQllu9SpxH7gRm-K0vlQ4UzaHHfyYsPeHFyqoLBQtwf_djajEHdQ1hgmGT3z3DMkKPyJYzvsPZ3dNYXEY9XXsfytS0NMDrIn0tCMrvTQ0qLlcv5KR_kP217QUH1XltKE_QEP1/s512-rw/favicon1200.jpg",
            popupDelayMs: 1500
        },

        init: function () {
            this.detectInstalledState();
            this.injectStyles();
            this.injectManifest();
            this.registerAdvancedSW();
            this.initInstallUI();
            this.bindFooterDocking();
        },

        detectInstalledState: function () {
            const standaloneMatch =
                window.matchMedia('(display-mode: standalone)').matches ||
                window.navigator.standalone === true;
            this.isInstalled = standaloneMatch || localStorage.getItem('pwa_installed') === 'true';
        },

        injectStyles: function () {
            if (document.getElementById('theenddainik-pwa-style')) return;

            const css = `
                @keyframes pwaPopupIn {
                    0% {
                        opacity: 0;
                        transform: translateY(28px) scale(0.94);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                #pware-banner {
                    display: none;
                    position: fixed;
                    bottom: 20px;
                    left: 20px;
                    max-width: 340px;
                    width: calc(100% - 40px);
                    background: #ffffff;
                    padding: 12px 14px;
                    border-radius: 12px;
                    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
                    z-index: 999999;
                    align-items: center;
                    gap: 10px;
                    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                    border: 1px solid #e5e7eb;
                    animation: pwaPopupIn 0.35s ease-out;
                    box-sizing: border-box;
                }

                #pware-banner.is-docked-footer {
                    position: absolute;
                    bottom: auto;
                    left: 20px;
                    z-index: 50;
                    animation: none;
                }

                #pware-banner img {
                    width: 44px;
                    height: 44px;
                    border-radius: 10px;
                    object-fit: cover;
                    flex-shrink: 0;
                }

                #pware-banner .pwa-info {
                    flex-grow: 1;
                    min-width: 0;
                }

                #pware-banner .pwa-title {
                    font-weight: 700;
                    font-size: 14px;
                    color: #111827;
                    line-height: 1.25;
                }

                #pware-banner .pwa-sub {
                    font-size: 12px;
                    color: #4b5563;
                    margin-top: 2px;
                    line-height: 1.3;
                }

                #pwa-install-btn {
                    background: #2196f3;
                    color: #ffffff;
                    border: none;
                    padding: 8px 14px;
                    border-radius: 7px;
                    font-weight: 600;
                    font-size: 13px;
                    cursor: pointer;
                    flex-shrink: 0;
                    transition: background 0.2s ease;
                }

                #pwa-install-btn:hover {
                    background: #1976d2;
                }

                @media (max-width: 480px) {
                    #pware-banner {
                        left: 12px;
                        right: 12px;
                        bottom: 14px;
                        width: calc(100% - 24px);
                        max-width: none;
                    }
                    #pware-banner.is-docked-footer {
                        left: 12px;
                        right: 12px;
                        width: calc(100% - 24px);
                    }
                }
            `;

            const styleEl = document.createElement('style');
            styleEl.id = 'theenddainik-pwa-style';
            styleEl.textContent = css;
            document.head.appendChild(styleEl);
        },

        injectManifest: function () {
            if (document.querySelector('link[rel="manifest"]')) return;

            const manifest = {
                "name": this.settings.name,
                "short_name": this.settings.shortName,
                "start_url": "/",
                "scope": "/",
                "display": "standalone",
                "background_color": "#ffffff",
                "theme_color": this.settings.themeColor,
                "icons": [
                    {
                        "src": this.settings.icon,
                        "sizes": "192x192",
                        "type": "image/jpeg",
                        "purpose": "any"
                    },
                    {
                        "src": this.settings.icon,
                        "sizes": "512x512",
                        "type": "image/jpeg",
                        "purpose": "any maskable"
                    }
                ]
            };

            const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
            const manifestUrl = URL.createObjectURL(blob);

            const link = document.createElement('link');
            link.rel = 'manifest';
            link.href = manifestUrl;
            document.head.appendChild(link);

            const appleIcon = document.createElement('link');
            appleIcon.rel = 'apple-touch-icon';
            appleIcon.href = this.settings.icon;
            document.head.appendChild(appleIcon);

            const themeMeta = document.createElement('meta');
            themeMeta.name = 'theme-color';
            themeMeta.content = this.settings.themeColor;
            document.head.appendChild(themeMeta);
        },

        registerAdvancedSW: function () {
            if (!('serviceWorker' in navigator)) return;

            const swCode = `
                const CACHE_NAME = 'theenddainik-v2-3';
                const OFFLINE_URL = '/';

                self.addEventListener('install', (event) => {
                    event.waitUntil(
                        caches.open(CACHE_NAME).then((cache) => cache.add(OFFLINE_URL))
                    );
                    self.skipWaiting();
                });

                self.addEventListener('activate', (event) => {
                    event.waitUntil(
                        caches.keys().then((keys) =>
                            Promise.all(
                                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
                            )
                        )
                    );
                    self.clients.claim();
                });

                self.addEventListener('fetch', (event) => {
                    if (event.request.mode === 'navigate') {
                        event.respondWith(
                            fetch(event.request).catch(() => caches.match(OFFLINE_URL))
                        );
                    }
                });
            `;

            const blob = new Blob([swCode], { type: 'application/javascript' });
            const swUrl = URL.createObjectURL(blob);

            navigator.serviceWorker.register(swUrl).then(() => {
                console.log("TheEndDainik PWA: Service Worker Active");
            }).catch((err) => {
                console.error("TheEndDainik PWA: SW registration failed", err);
            });
        },

        initInstallUI: function () {
            if (document.getElementById('pware-banner')) return;

            const bannerHTML = `
                <div id="pware-banner" role="region" aria-label="${this.settings.name} App">
                    <img src="${this.settings.icon}" alt="${this.settings.name}" />
                    <div class="pwa-info">
                        <div class="pwa-title">${this.settings.name}</div>
                        <div id="pwa-sub-text" class="pwa-sub">${
                            this.isInstalled
                                ? 'App installed • Always ready in footer'
                                : 'Install app for faster access'
                        }</div>
                    </div>
                    <button id="pwa-install-btn" type="button">${this.isInstalled ? 'Installed' : 'Install'}</button>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', bannerHTML);

            const banner = document.getElementById('pware-banner');
            const installBtn = document.getElementById('pwa-install-btn');
            const subText = document.getElementById('pwa-sub-text');

            const showBanner = () => {
                banner.style.display = 'flex';
                this.updateFooterDocking();
            };

            setTimeout(showBanner, this.settings.popupDelayMs);

            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                this.deferredPrompt = e;
                this.isInstalled = false;
                installBtn.textContent = 'Install';
                subText.textContent = 'Install app for faster access';
                showBanner();
            });

            window.addEventListener('appinstalled', () => {
                this.isInstalled = true;
                this.deferredPrompt = null;
                localStorage.setItem('pwa_installed', 'true');
                installBtn.textContent = 'Installed';
                subText.textContent = 'App installed • Always ready in footer';
                showBanner();
            });

            installBtn.addEventListener('click', async () => {
                if (this.deferredPrompt) {
                    this.deferredPrompt.prompt();
                    const { outcome } = await this.deferredPrompt.userChoice;
                    if (outcome === 'accepted') {
                        this.isInstalled = true;
                        localStorage.setItem('pwa_installed', 'true');
                        installBtn.textContent = 'Installed';
                        subText.textContent = 'App installed • Always ready in footer';
                    }
                    this.deferredPrompt = null;
                    showBanner();
                } else {
                    subText.textContent = this.isInstalled
                        ? 'App installed • Open from device menu'
                        : 'Use browser menu → "Install app" or "Add to Home Screen"';
                    showBanner();
                }
            });
        },

        getFooterElement: function () {
            return document.querySelector('footer, #footer-wrapper, .footer, .Footer');
        },

        updateFooterDocking: function () {
            const banner = document.getElementById('pware-banner');
            if (!banner || banner.style.display === 'none') return;

            const footer = this.getFooterElement();
            if (!footer) {
                banner.classList.remove('is-docked-footer');
                banner.style.top = 'auto';
                banner.style.bottom = window.innerWidth <= 480 ? '14px' : '20px';
                return;
            }

            const footerRect = footer.getBoundingClientRect();
            const bannerHeight = banner.offsetHeight || 72;
            const viewportHeight = window.innerHeight;

            if (footerRect.top <= viewportHeight - 16) {
                if (window.getComputedStyle(document.body).position === 'static') {
                    document.body.style.position = 'relative';
                }
                const docHeight = document.documentElement.scrollHeight;
                const footerTopInDoc = footerRect.top + window.scrollY;
                const targetTop = Math.min(
                    docHeight - bannerHeight - 16,
                    Math.max(footerTopInDoc + 12, window.scrollY + viewportHeight - bannerHeight - 20)
                );
                banner.classList.add('is-docked-footer');
                banner.style.top = targetTop + 'px';
                banner.style.bottom = 'auto';
            } else {
                banner.classList.remove('is-docked-footer');
                banner.style.top = 'auto';
                banner.style.bottom = window.innerWidth <= 480 ? '14px' : '20px';
            }
        },

        bindFooterDocking: function () {
            const onScrollOrResize = () => window.requestAnimationFrame(() => this.updateFooterDocking());
            window.addEventListener('scroll', onScrollOrResize, { passive: true });
            window.addEventListener('resize', onScrollOrResize, { passive: true });
        },

        multiFunction: {
            checkStatus: function () {
                return {
                    serviceWorkerSupported: 'serviceWorker' in navigator,
                    manifestInjected: !!document.querySelector('link[rel="manifest"]'),
                    isInstalled: PWA_MANAGER.isInstalled
                };
            },
            resetInstalledFlag: function () {
                localStorage.removeItem('pwa_installed');
                PWA_MANAGER.isInstalled = false;
                console.log("PWA installed flag reset.");
            }
        }
    };

    window.PWA_MANAGER = PWA_MANAGER;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => PWA_MANAGER.init());
    } else {
        PWA_MANAGER.init();
    }
})();
