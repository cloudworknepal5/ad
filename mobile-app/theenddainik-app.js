/**
 * TheEndDainik - Universal PWA Manager (v2.4)
 * Styled after TheEndDainik compact bottom-left button.
 * Always fixed on bottom-left (including over footer) and stays visible after install.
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
            popupDelayMs: 1200
        },

        init: function () {
            this.detectInstalledState();
            this.injectStyles();
            this.injectManifest();
            this.registerAdvancedSW();
            this.initInstallUI();
        },

        detectInstalledState: function () {
            const standaloneMatch =
                window.matchMedia('(display-mode: standalone)').matches ||
                window.navigator.standalone === true;
            this.isInstalled = standaloneMatch || localStorage.getItem('pwa_installed') === 'true';
        },

        injectStyles: function () {
            if (document.getElementById('crimenews-pwa-style')) return;

            const css = `
                @keyframes pwaBtnPop {
                    0% {
                        opacity: 0;
                        transform: translateY(16px) scale(0.85);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                #pware-banner {
                    display: none;
                    position: fixed !important;
                    bottom: 20px;
                    left: 20px;
                    width: auto;
                    max-width: none;
                    height: 44px;
                    padding: 4px 12px 4px 5px;
                    border-radius: 999px;
                    background: #ffffff;
                    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);
                    border: 1px solid rgba(33, 150, 243, 0.28);
                    z-index: 999999;
                    align-items: center;
                    gap: 8px;
                    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                    animation: pwaBtnPop 0.3s ease-out;
                    box-sizing: border-box;
                    cursor: pointer;
                    user-select: none;
                }

                #pware-banner:hover {
                    box-shadow: 0 8px 24px rgba(33, 150, 243, 0.32);
                    transform: translateY(-1px);
                }

                #pware-banner img {
                    width: 34px;
                    height: 34px;
                    border-radius: 50%;
                    object-fit: cover;
                    flex-shrink: 0;
                }

                #pwa-install-btn {
                    background: #2196f3;
                    color: #ffffff;
                    border: none;
                    padding: 5px 10px;
                    border-radius: 999px;
                    font-weight: 600;
                    font-size: 12px;
                    line-height: 1.2;
                    cursor: pointer;
                    white-space: nowrap;
                    flex-shrink: 0;
                }

                #pwa-install-btn.is-installed {
                    background: #0f766e;
                }

                #pwa-toast-tip {
                    display: none;
                    position: fixed !important;
                    bottom: 72px;
                    left: 20px;
                    background: #111827;
                    color: #ffffff;
                    font-size: 11px;
                    line-height: 1.35;
                    padding: 6px 10px;
                    border-radius: 8px;
                    max-width: 240px;
                    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
                    z-index: 999999;
                    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                }

                @media (max-width: 600px) {
                    #pware-banner {
                        bottom: 16px;
                        left: 14px;
                        height: 40px;
                        padding: 3px 10px 3px 4px;
                        gap: 6px;
                    }
                    #pware-banner img {
                        width: 32px;
                        height: 32px;
                    }
                    #pwa-install-btn {
                        padding: 4px 9px;
                        font-size: 11px;
                    }
                    #pwa-toast-tip {
                        bottom: 64px;
                        left: 14px;
                        font-size: 10.5px;
                    }
                }
            `;

            const styleEl = document.createElement('style');
            styleEl.id = 'crimenews-pwa-style';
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
                        "type": "image/png",
                        "purpose": "any"
                    },
                    {
                        "src": this.settings.icon,
                        "sizes": "512x512",
                        "type": "image/png",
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
                const CACHE_NAME = 'crimenews-v2-4';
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

            navigator.serviceWorker.register(swUrl).catch((err) => {
                console.error("crimenews PWA: SW registration failed", err);
            });
        },

        initInstallUI: function () {
            if (document.getElementById('pware-banner')) return;

            const uiHTML = `
                <div id="pwa-toast-tip" role="status" aria-live="polite"></div>
                <div id="pware-banner" role="button" tabindex="0" aria-label="${this.settings.name} App">
                    <img src="${this.settings.icon}" alt="${this.settings.name}" />
                    <button id="pwa-install-btn" type="button" class="${this.isInstalled ? 'is-installed' : ''}">${
                        this.isInstalled ? 'App ✓' : 'App'
                    }</button>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', uiHTML);

            const banner = document.getElementById('pware-banner');
            const installBtn = document.getElementById('pwa-install-btn');
            const tipBox = document.getElementById('pwa-toast-tip');
            let tipTimer = null;

            const showTip = (msg) => {
                tipBox.textContent = msg;
                tipBox.style.display = 'block';
                clearTimeout(tipTimer);
                tipTimer = setTimeout(() => {
                    tipBox.style.display = 'none';
                }, 3200);
            };

            const syncButtonState = () => {
                installBtn.textContent = this.isInstalled ? 'App ✓' : 'App';
                installBtn.classList.toggle('is-installed', this.isInstalled);
            };

            const showBanner = () => {
                syncButtonState();
                banner.style.display = 'inline-flex';
            };

            setTimeout(showBanner, this.settings.popupDelayMs);

            window.addEventListener('beforeinstallprompt', (e) => {
                e.preventDefault();
                this.deferredPrompt = e;
                this.isInstalled = false;
                showBanner();
            });

            window.addEventListener('appinstalled', () => {
                this.isInstalled = true;
                this.deferredPrompt = null;
                localStorage.setItem('pwa_installed', 'true');
                showBanner();
                showTip('एप इन्स्टल भयो! सधैँ बायाँ कुनामा उपलब्ध छ।');
            });

            const triggerInstall = async (event) => {
                event.stopPropagation();

                if (this.deferredPrompt) {
                    this.deferredPrompt.prompt();
                    const { outcome } = await this.deferredPrompt.userChoice;
                    if (outcome === 'accepted') {
                        this.isInstalled = true;
                        localStorage.setItem('pwa_installed', 'true');
                        showBanner();
                        showTip('एप इन्स्टल भयो!');
                    }
                    this.deferredPrompt = null;
                } else {
                    showBanner();
                    if (this.isInstalled) {
                        showTip('एप पहिले नै इन्स्टल भइसकेको छ।');
                    } else {
                        showTip('ब्राउजर मेनुबाट "Install app" वा "Add to Home Screen" छान्नुहोस्।');
                    }
                }
            };

            installBtn.addEventListener('click', triggerInstall);
            banner.addEventListener('click', triggerInstall);
            banner.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerInstall(e);
                }
            });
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
