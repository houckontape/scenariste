use crate::models::project_location::{CreateProjectLocationInput, ProjectLocation};
use crate::repository::project_location_repository::ProjectLocationRepository;
use sqlx::PgPool;
use thiserror::Error;
use uuid::Uuid;

#[derive(Error, Debug)]
pub enum ProjectLocationServiceError {
    #[error("Erreur de base de données : {0}")]
    DatabaseError(#[from] sqlx::Error),
    #[error("Accès non autorisé")]
    Unauthorized,
    #[error("Le nom du lieu doit contenir entre 1 et 255 caractères")]
    InvalidInput,
    #[error("Un lieu porte déjà ce nom dans le projet")]
    AlreadyExists,
}

pub struct ProjectLocationService;

impl ProjectLocationService {
    pub async fn list_locations(
        pool: &PgPool,
        project_id: Uuid,
        user_id: Uuid,
    ) -> Result<Vec<ProjectLocation>, ProjectLocationServiceError> {
        ProjectLocationRepository::list_by_project(pool, project_id, user_id)
            .await
            .map_err(ProjectLocationServiceError::DatabaseError)
    }

    pub async fn create_location(
        pool: &PgPool,
        project_id: Uuid,
        user_id: Uuid,
        input: CreateProjectLocationInput,
    ) -> Result<ProjectLocation, ProjectLocationServiceError> {
        let name = input.name.trim();
        if name.is_empty() || name.chars().count() > 255 {
            return Err(ProjectLocationServiceError::InvalidInput);
        }

        ProjectLocationRepository::create(
            pool,
            project_id,
            user_id,
            name.to_owned(),
            input.description,
        )
        .await
        .map_err(|error| match error {
            sqlx::Error::RowNotFound => ProjectLocationServiceError::Unauthorized,
            sqlx::Error::Database(database_error)
                if database_error.constraint() == Some("unique_project_location_name") =>
            {
                ProjectLocationServiceError::AlreadyExists
            }
            error => ProjectLocationServiceError::DatabaseError(error),
        })
    }
}
