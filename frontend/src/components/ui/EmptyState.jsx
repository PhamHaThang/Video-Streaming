import React from "react";
import { Inbox } from "lucide-react";
import { Link } from "react-router-dom";

export default function EmptyState({
    icon: Icon = Inbox,
    title = "Không có dữ liệu",
    description,
    action,
}) {
    const renderAction = () => {
        if (!action) return null;
        // If action is a plain object with {label, to}, render as a Link
        if (typeof action === "object" && action !== null && !React.isValidElement(action) && action.label && action.to) {
            return (
                <Link
                    to={action.to}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-stream-red text-white font-medium hover:bg-stream-red/90 transition-colors"
                    style={{ fontSize: 13 }}
                >
                    {action.label}
                </Link>
            );
        }
        // Otherwise render as a React element directly
        return action;
    };

    const actionElement = renderAction();

    return (
        <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-stream-red/10 flex items-center justify-center mb-5">
                <Icon className="w-7 h-7 text-stream-red" />
            </div>
            <h3 className="font-medium mb-1" style={{ fontSize: 16 }}>
                {title}
            </h3>
            {description && (
                <p
                    className="text-muted-foreground max-w-sm"
                    style={{ fontSize: 13, lineHeight: 1.6 }}>
                    {description}
                </p>
            )}
            {actionElement && <div className="mt-5">{actionElement}</div>}
        </div>
    );
}
