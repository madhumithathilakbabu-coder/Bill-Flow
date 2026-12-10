import {
    ShieldCheck,
    Receipt,
    Users,
    ChartNoAxesCombined
} from "lucide-react";
import { usePlatformBranding } from "./platformBrandingStore";

const currentYear = new Date().getFullYear();

function AuthLayout({ children, title, subtitle }) {
    const { branding } = usePlatformBranding();

    return (
        <div className="auth-page">

            <div className="auth-background-shape shape-one"></div>
            <div className="auth-background-shape shape-two"></div>

            <div className="auth-wrapper">

                {/* LEFT BRANDING SECTION */}
                <div className="auth-brand-panel">

                    <div className="brand-logo">
                        <div className="brand-icon">
                            {branding.logo_url ? <img src={branding.logo_url} alt="" /> : <Receipt size={25} />}
                        </div>
                        <span>{branding.platform_name}</span>
                    </div>

                    <div className="brand-content">
                        <span className="brand-tag">
                            SMART BUSINESS MANAGEMENT
                        </span>

                        <h1>
                            {branding.tagline}
                        </h1>

                        <p>
                            {branding.description}
                        </p>

                        <div className="brand-features">
                            <div>
                                <ShieldCheck />
                                <span>Secure business management</span>
                            </div>

                            <div>
                                <Users />
                                <span>Multiple workspace support</span>
                            </div>

                            <div>
                                <ChartNoAxesCombined />
                                <span>Real-time business insights</span>
                            </div>
                        </div>
                    </div>

                    <div className="brand-footer">
                        © {currentYear} {branding.platform_name}. All rights reserved.
                    </div>

                </div>

                {/* RIGHT FORM SECTION */}
                <div className="auth-form-panel">

                    <div className="auth-form-content">

                        <div className="mobile-brand">
                            {branding.logo_url ? <img src={branding.logo_url} alt="" /> : <Receipt size={25} />}
                            <span>{branding.platform_name}</span>
                        </div>

                        <div className="form-heading">
                            <span className="form-label">YOUR ACCOUNT</span>
                            <h2>{title}</h2>
                            <p>{subtitle}</p>
                        </div>

                        {children}

                    </div>

                </div>

            </div>
        </div>
    );
}

export default AuthLayout;