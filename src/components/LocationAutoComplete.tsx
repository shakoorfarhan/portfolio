"use client";
import { useState, useEffect } from "react";

interface Props {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    placeholder?: string;
}

export default function LocationAutocomplete({ value, onChange, className, placeholder }: Props) {
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchSuggestions = async (input: string) => {
        if (!input) {
            setSuggestions([]);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(
                `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(
                    input
                )}&limit=5&apiKey=${process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY}`
            );
            const data = await res.json();
            setSuggestions(data.features || []);
        } catch (err) {
            console.error("Geoapify error:", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={{
                position: "relative",
                width: "100%",
                display: "inline-block",
                marginBottom: "45px", // prevent bottom spacing
            }}
        >
            <input
                type="text"
                value={value}
                onChange={(e) => {
                    onChange(e.target.value);
                    fetchSuggestions(e.target.value);
                }}
                placeholder={placeholder || "Start typing your city..."}
                className={className}
                style={{
                    borderBottomLeftRadius:
                        suggestions.length > 0 ? "0px" : "12px",
                    borderBottomRightRadius:
                        suggestions.length > 0 ? "0px" : "12px",
                }}
            />

            {loading && (
                <div
                    style={{
                        position: "absolute",
                        top: "calc(100% + 4px)",
                        left: "1rem",
                        fontSize: "0.8rem",
                        color: "#888",
                    }}
                >
                    Loading...
                </div>
            )}

            {suggestions.length > 0 && (
                <ul
                    style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        right: 0,
                        background: "#fff",
                        border: "2px solid #e5e7eb",
                        borderTop: "none",
                        borderRadius: "0 0 12px 12px",
                        listStyle: "none",
                        margin: 0,
                        padding: 0,
                        zIndex: 1000,
                        maxHeight: "220px",
                        overflowY: "auto",
                        boxShadow: "0 6px 12px rgba(0,0,0,0.08)",
                    }}
                >
                    {suggestions.map((s, i) => (
                        <li
                            key={i}
                            onClick={() => {
                                onChange(s.properties.formatted);
                                setSuggestions([]);
                            }}
                            style={{
                                padding: "0.75rem 1.25rem",
                                cursor: "pointer",
                                background: "#fff",
                                borderBottom:
                                    i === suggestions.length - 1
                                        ? "none"
                                        : "1px solid #f1f5f9",
                                transition: "background 0.2s ease",
                            }}
                            onMouseEnter={(e) =>
                                (e.currentTarget.style.background = "#f8fafc")
                            }
                            onMouseLeave={(e) =>
                                (e.currentTarget.style.background = "#fff")
                            }
                        >
                            {s.properties.formatted}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}