import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { DEFAULT_PLATFORM_BRANDING } from "./platformBrandingDefaults";
import { PlatformBrandingContext } from "./platformBrandingStore";

export default function PlatformBrandingProvider({ children }) {
    const [branding, setBranding] = useState(DEFAULT_PLATFORM_BRANDING);

    const refreshBranding = useCallback(async () => {
        const response = await api.get("/platform-branding");
        const nextBranding = { ...DEFAULT_PLATFORM_BRANDING, ...response.data.branding };
        setBranding(nextBranding);
        return nextBranding;
    }, []);

    useEffect(() => {
        refreshBranding().catch((error) => {
            console.error("Unable to load platform branding:", error);
        });
    }, [refreshBranding]);

    useEffect(() => {
        const root = document.documentElement;
        const platformFont = `"${branding.font_family}", "DM Sans", sans-serif`;
        root.style.setProperty("--platform-ink", branding.text_color);
        root.style.setProperty("--platform-muted", `color-mix(in srgb, ${branding.text_color} 64%, ${branding.surface_color})`);
        root.style.setProperty("--platform-primary", branding.primary_color);
        root.style.setProperty("--platform-primary-deep", branding.secondary_color);
        root.style.setProperty("--platform-cyan", branding.accent_color);
        root.style.setProperty("--platform-line", `color-mix(in srgb, ${branding.text_color} 12%, ${branding.background_color})`);
        root.style.setProperty("--platform-page", branding.background_color);
        root.style.setProperty("--platform-surface", branding.surface_color);
        root.style.setProperty("--platform-font-family", platformFont);
        document.title = branding.platform_name || DEFAULT_PLATFORM_BRANDING.platform_name;

        let favicon = document.querySelector('link[rel="icon"]');
        if (!favicon) {
            favicon = document.createElement("link");
            favicon.rel = "icon";
            document.head.appendChild(favicon);
        }
        favicon.href = branding.favicon_url || "/favicon.svg";
    }, [branding]);

    return (
        <PlatformBrandingContext.Provider value={{ branding, refreshBranding }}>
            {children}
        </PlatformBrandingContext.Provider>
    );
}
