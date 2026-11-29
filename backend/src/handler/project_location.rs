use crate::models::auth::Claims;
use crate::models::project_location::CreateProjectLocationInput;
use crate::service::project_location_service::{
    ProjectLocationService, ProjectLocationServiceError,
};
use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use sqlx::PgPool;
use uuid::Uuid;

pub async fn list_locations(
    State(pool): State<PgPool>,
    claims: Claims,
    Path(project_id): Path<Uuid>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match ProjectLocationService::list_locations(&pool, project_id, claims.sub).await {
        Ok(locations) => Ok(Json(locations)),
        Err(error) => Err(handle_service_error(error)),
    }
}

pub async fn create_location(
    State(pool): State<PgPool>,
    claims: Claims,
    Path(project_id): Path<Uuid>,
    Json(payload): Json<CreateProjectLocationInput>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match ProjectLocationService::create_location(&pool, project_id, claims.sub, payload).await {
        Ok(location) => Ok((StatusCode::CREATED, Json(location))),
        Err(error) => Err(handle_service_error(error)),
    }
}

fn handle_service_error(error: ProjectLocationServiceError) -> (StatusCode, String) {
    match error {
        ProjectLocationServiceError::Unauthorized => {
            (StatusCode::FORBIDDEN, "Accès refusé".to_string())
        }
        ProjectLocationServiceError::InvalidInput => (
            StatusCode::BAD_REQUEST,
            "Le nom du lieu doit contenir entre 1 et 255 caractères".to_string(),
        ),
        ProjectLocationServiceError::AlreadyExists => (
            StatusCode::CONFLICT,
            "Un lieu porte déjà ce nom dans le projet".to_string(),
        ),
        ProjectLocationServiceError::DatabaseError(error) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("Erreur serveur : {}", error),
        ),
    }
}
