import { createContext, useContext } from "react";
import { DEFAULT_PLATFORM_BRANDING } from "./platformBrandingDefaults";

export const PlatformBrandingContext = createContext({
    branding: DEFAULT_PLATFORM_BRANDING,
    refreshBranding: async () => DEFAULT_PLATFORM_BRANDING
});

export function usePlatformBranding() {
    return useContext(PlatformBrandingContext);
}
