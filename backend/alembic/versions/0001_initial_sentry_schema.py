"""initial_sentry_schema

Revision ID: 0001_initial_sentry
Revises:
Create Date: 2026-12-11 18:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_sentry"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JSON_VARIANT = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    # 1. users
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=32), nullable=False, server_default="viewer"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_role", "users", ["role"])
    op.create_index("ix_users_created_at", "users", ["created_at"])

    # 2. datasets
    op.create_table(
        "datasets",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("source_type", sa.String(length=64), nullable=False),
        sa.Column("file_path", sa.Text(), nullable=False),
        sa.Column("record_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("feature_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("provenance_hash", sa.String(length=128), nullable=True),
        sa.Column("split_config", JSON_VARIANT, nullable=False),
        sa.Column("leakage_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("name"),
    )
    op.create_index("ix_datasets_id", "datasets", ["id"])
    op.create_index("ix_datasets_source_type", "datasets", ["source_type"])
    op.create_index("ix_datasets_created_at", "datasets", ["created_at"])

    # 3. model_registry
    op.create_table(
        "model_registry",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("model_type", sa.String(length=48), nullable=False),
        sa.Column("version", sa.String(length=48), nullable=False),
        sa.Column("artifact_path", sa.Text(), nullable=False),
        sa.Column("scaler_path", sa.Text(), nullable=True),
        sa.Column("hyperparameters", JSON_VARIANT, nullable=False),
        sa.Column("metrics_summary", JSON_VARIANT, nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_model_registry_id", "model_registry", ["id"])
    op.create_index("ix_model_registry_model_type", "model_registry", ["model_type"])
    op.create_index("ix_model_registry_is_active", "model_registry", ["is_active"])
    op.create_index("ix_model_registry_created_at", "model_registry", ["created_at"])

    # 4. incidents
    op.create_table(
        "incidents",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("incident_code", sa.String(length=32), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("severity", sa.String(length=24), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="Open"),
        sa.Column("unified_risk_score", sa.Float(), nullable=False, server_default="0"),
        sa.Column("correlation_rule", sa.String(length=80), nullable=False),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_incidents_id", "incidents", ["id"])
    op.create_index("ix_incidents_incident_code", "incidents", ["incident_code"], unique=True)
    op.create_index("ix_incidents_severity", "incidents", ["severity"])
    op.create_index("ix_incidents_status", "incidents", ["status"])
    op.create_index("ix_incidents_created_at", "incidents", ["created_at"])

    # 5. defense_configurations
    op.create_table(
        "defense_configurations",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("feature_range_validation", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("adversarial_training_blend", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("anomaly_gate_threshold", sa.Float(), nullable=False, server_default="0.7"),
        sa.Column("untrusted_log_isolation", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("strict_evidence_id_verification", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("require_human_approval_for_containment", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("updated_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("name"),
    )
    op.create_index("ix_defense_configurations_id", "defense_configurations", ["id"])
    op.create_index("ix_defense_configurations_is_active", "defense_configurations", ["is_active"])
    op.create_index("ix_defense_configurations_created_at", "defense_configurations", ["created_at"])

    # 6. network_flows
    op.create_table(
        "network_flows",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("dataset_id", sa.Integer(), sa.ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True),
        sa.Column("src_ip", sa.String(length=64), nullable=False),
        sa.Column("dst_ip", sa.String(length=64), nullable=False),
        sa.Column("src_port", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("dst_port", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("protocol", sa.String(length=16), nullable=False),
        sa.Column("split_partition", sa.String(length=24), nullable=True),
        sa.Column("ground_truth_label", sa.String(length=64), nullable=True),
        sa.Column("flow_timestamp", sa.DateTime(timezone=True), nullable=False),
        sa.Column("features", JSON_VARIANT, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_network_flows_id", "network_flows", ["id"])
    op.create_index("ix_network_flows_dataset_id", "network_flows", ["dataset_id"])
    op.create_index("ix_network_flows_src_ip", "network_flows", ["src_ip"])
    op.create_index("ix_network_flows_dst_ip", "network_flows", ["dst_ip"])
    op.create_index("ix_network_flows_protocol", "network_flows", ["protocol"])
    op.create_index("ix_network_flows_split_partition", "network_flows", ["split_partition"])
    op.create_index("ix_network_flows_flow_timestamp", "network_flows", ["flow_timestamp"])
    op.create_index("ix_network_flows_created_at", "network_flows", ["created_at"])

    # 7. predictions
    op.create_table(
        "predictions",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("flow_id", sa.Integer(), sa.ForeignKey("network_flows.id", ondelete="CASCADE"), nullable=False),
        sa.Column("model_id", sa.Integer(), sa.ForeignKey("model_registry.id", ondelete="SET NULL"), nullable=True),
        sa.Column("xgb_label", sa.String(length=64), nullable=False),
        sa.Column("xgb_confidence", sa.Float(), nullable=False),
        sa.Column("iforest_score", sa.Float(), nullable=False),
        sa.Column("hybrid_risk", sa.Float(), nullable=False),
        sa.Column("decision_policy", sa.String(length=64), nullable=False),
        sa.Column("shap_explanation", JSON_VARIANT, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_predictions_id", "predictions", ["id"])
    op.create_index("ix_predictions_flow_id", "predictions", ["flow_id"])
    op.create_index("ix_predictions_model_id", "predictions", ["model_id"])
    op.create_index("ix_predictions_hybrid_risk", "predictions", ["hybrid_risk"])
    op.create_index("ix_predictions_created_at", "predictions", ["created_at"])

    # 8. alerts
    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("alert_code", sa.String(length=32), nullable=False),
        sa.Column("prediction_id", sa.Integer(), sa.ForeignKey("predictions.id", ondelete="SET NULL"), nullable=True),
        sa.Column("incident_id", sa.Integer(), sa.ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True),
        sa.Column("host", sa.String(length=120), nullable=False),
        sa.Column("src_ip", sa.String(length=64), nullable=False),
        sa.Column("dst_ip", sa.String(length=64), nullable=False),
        sa.Column("attack_class", sa.String(length=80), nullable=False),
        sa.Column("severity", sa.String(length=24), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="Open"),
        sa.Column("xgb_confidence", sa.Float(), nullable=False, server_default="0"),
        sa.Column("iforest_score", sa.Float(), nullable=False, server_default="0"),
        sa.Column("hybrid_risk", sa.Float(), nullable=False, server_default="0"),
        sa.Column("triaged_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_alerts_id", "alerts", ["id"])
    op.create_index("ix_alerts_alert_code", "alerts", ["alert_code"], unique=True)
    op.create_index("ix_alerts_prediction_id", "alerts", ["prediction_id"])
    op.create_index("ix_alerts_incident_id", "alerts", ["incident_id"])
    op.create_index("ix_alerts_host", "alerts", ["host"])
    op.create_index("ix_alerts_src_ip", "alerts", ["src_ip"])
    op.create_index("ix_alerts_dst_ip", "alerts", ["dst_ip"])
    op.create_index("ix_alerts_severity", "alerts", ["severity"])
    op.create_index("ix_alerts_status", "alerts", ["status"])
    op.create_index("ix_alerts_created_at", "alerts", ["created_at"])

    # 9. evidence
    op.create_table(
        "evidence",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("evidence_code", sa.String(length=32), nullable=False),
        sa.Column("incident_id", sa.Integer(), sa.ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False),
        sa.Column("alert_id", sa.Integer(), sa.ForeignKey("alerts.id", ondelete="SET NULL"), nullable=True),
        sa.Column("source_type", sa.String(length=64), nullable=False),
        sa.Column("is_trusted_source", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("raw_content", sa.Text(), nullable=False),
        sa.Column("metadata_json", JSON_VARIANT, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_evidence_id", "evidence", ["id"])
    op.create_index("ix_evidence_evidence_code", "evidence", ["evidence_code"], unique=True)
    op.create_index("ix_evidence_incident_id", "evidence", ["incident_id"])
    op.create_index("ix_evidence_alert_id", "evidence", ["alert_id"])
    op.create_index("ix_evidence_is_trusted_source", "evidence", ["is_trusted_source"])
    op.create_index("ix_evidence_created_at", "evidence", ["created_at"])

    # 10. graph_relationships
    op.create_table(
        "graph_relationships",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("incident_id", sa.Integer(), sa.ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False),
        sa.Column("source_type", sa.String(length=48), nullable=False),
        sa.Column("source_key", sa.String(length=120), nullable=False),
        sa.Column("target_type", sa.String(length=48), nullable=False),
        sa.Column("target_key", sa.String(length=120), nullable=False),
        sa.Column("relationship_type", sa.String(length=64), nullable=False),
        sa.Column("weight", sa.Float(), nullable=False, server_default="1.0"),
        sa.Column("evidence_id", sa.Integer(), sa.ForeignKey("evidence.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_graph_relationships_id", "graph_relationships", ["id"])
    op.create_index("ix_graph_relationships_incident_id", "graph_relationships", ["incident_id"])
    op.create_index("ix_graph_relationships_source_key", "graph_relationships", ["source_key"])
    op.create_index("ix_graph_relationships_target_key", "graph_relationships", ["target_key"])
    op.create_index("ix_graph_relationships_relationship_type", "graph_relationships", ["relationship_type"])
    op.create_index("ix_graph_relationships_evidence_id", "graph_relationships", ["evidence_id"])
    op.create_index("ix_graph_relationships_created_at", "graph_relationships", ["created_at"])

    # 11. investigations
    op.create_table(
        "investigations",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("incident_id", sa.Integer(), sa.ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False),
        sa.Column("defense_config_id", sa.Integer(), sa.ForeignKey("defense_configurations.id", ondelete="SET NULL"), nullable=True),
        sa.Column("model_used", sa.String(length=80), nullable=False),
        sa.Column("structured_report", JSON_VARIANT, nullable=False),
        sa.Column("cited_evidence_ids", JSON_VARIANT, nullable=False),
        sa.Column("citation_validity_rate", sa.Float(), nullable=False, server_default="0"),
        sa.Column("contradictions_found", JSON_VARIANT, nullable=False),
        sa.Column("uncertainty_notes", sa.Text(), nullable=True),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_investigations_id", "investigations", ["id"])
    op.create_index("ix_investigations_incident_id", "investigations", ["incident_id"])
    op.create_index("ix_investigations_created_at", "investigations", ["created_at"])

    # 12. experiments
    op.create_table(
        "experiments",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("experiment_code", sa.String(length=32), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("pipeline", sa.String(length=48), nullable=False),
        sa.Column("dataset_id", sa.Integer(), sa.ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True),
        sa.Column("model_id", sa.Integer(), sa.ForeignKey("model_registry.id", ondelete="SET NULL"), nullable=True),
        sa.Column("defense_config_id", sa.Integer(), sa.ForeignKey("defense_configurations.id", ondelete="SET NULL"), nullable=True),
        sa.Column("attack_config", JSON_VARIANT, nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="Pending"),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_experiments_id", "experiments", ["id"])
    op.create_index("ix_experiments_experiment_code", "experiments", ["experiment_code"], unique=True)
    op.create_index("ix_experiments_pipeline", "experiments", ["pipeline"])
    op.create_index("ix_experiments_status", "experiments", ["status"])
    op.create_index("ix_experiments_created_at", "experiments", ["created_at"])

    # 13. experiment_results
    op.create_table(
        "experiment_results",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("experiment_id", sa.Integer(), sa.ForeignKey("experiments.id", ondelete="CASCADE"), nullable=False),
        sa.Column("clean_f1", sa.Float(), nullable=True),
        sa.Column("adversarial_f1", sa.Float(), nullable=True),
        sa.Column("attack_success_rate", sa.Float(), nullable=True),
        sa.Column("false_positive_rate", sa.Float(), nullable=True),
        sa.Column("robustness_gap", sa.Float(), nullable=True),
        sa.Column("defense_recovery", sa.Float(), nullable=True),
        sa.Column("citation_validity", sa.Float(), nullable=True),
        sa.Column("evidence_support_rate", sa.Float(), nullable=True),
        sa.Column("raw_metrics", JSON_VARIANT, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_experiment_results_id", "experiment_results", ["id"])
    op.create_index("ix_experiment_results_experiment_id", "experiment_results", ["experiment_id"])
    op.create_index("ix_experiment_results_created_at", "experiment_results", ["created_at"])

    # 14. audit_logs
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("actor_email", sa.String(length=255), nullable=False),
        sa.Column("action", sa.String(length=96), nullable=False),
        sa.Column("target", sa.String(length=200), nullable=False),
        sa.Column("outcome", sa.String(length=64), nullable=False),
        sa.Column("details", JSON_VARIANT, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_audit_logs_id", "audit_logs", ["id"])
    op.create_index("ix_audit_logs_user_id", "audit_logs", ["user_id"])
    op.create_index("ix_audit_logs_actor_email", "audit_logs", ["actor_email"])
    op.create_index("ix_audit_logs_action", "audit_logs", ["action"])
    op.create_index("ix_audit_logs_created_at", "audit_logs", ["created_at"])


def downgrade() -> None:
    op.drop_table("audit_logs")
    op.drop_table("experiment_results")
    op.drop_table("experiments")
    op.drop_table("investigations")
    op.drop_table("graph_relationships")
    op.drop_table("evidence")
    op.drop_table("alerts")
    op.drop_table("predictions")
    op.drop_table("network_flows")
    op.drop_table("defense_configurations")
    op.drop_table("incidents")
    op.drop_table("model_registry")
    op.drop_table("datasets")
    op.drop_table("users")
