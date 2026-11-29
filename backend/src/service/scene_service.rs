use crate::models::scene::{CreateSceneInput, Scene, UpdateSceneInput};
use crate::repository::scene_repository::SceneRepository;
use sqlx::PgPool;
use thiserror::Error;
use uuid::Uuid;

#[derive(Error, Debug)]
pub enum SceneServiceError {
    #[error("Erreur de base de données: {0}")]
    DatabaseError(#[from] sqlx::Error),
    #[error("Scène non trouvée ou accès refusé")]
    NotFound,
    #[error("Action non autorisée")]
    Unauthorized,
    #[error("Le lieu doit appartenir au même projet que la scène")]
    InvalidLocation,
}

pub struct SceneService;

impl SceneService {
    pub async fn list_scenes(
        pool: &PgPool,
        project_id: Uuid,
        user_id: Uuid,
    ) -> Result<Vec<Scene>, SceneServiceError> {
        SceneRepository::list_by_project(pool, project_id, user_id)
            .await
            .map_err(SceneServiceError::from)
    }

    pub async fn get_scene(
        pool: &PgPool,
        scene_id: Uuid,
        user_id: Uuid,
    ) -> Result<Scene, SceneServiceError> {
        let scene = SceneRepository::find_by_id(pool, scene_id, user_id).await?;

        scene.ok_or(SceneServiceError::NotFound)
    }

    pub async fn create_scene(
        pool: &PgPool,
        user_id: Uuid,
        input: CreateSceneInput,
    ) -> Result<Scene, SceneServiceError> {
        let has_location = input.location_id.is_some();
        // Le repository vérifie déjà l'accès, mais on pourrait affiner ici si besoin
        SceneRepository::create(pool, user_id, input)
            .await
            .map_err(|error| map_scene_write_error(error, has_location))
    }

    pub async fn update_scene(
        pool: &PgPool,
        scene_id: Uuid,
        user_id: Uuid,
        input: UpdateSceneInput,
    ) -> Result<Scene, SceneServiceError> {
        let has_location = input.location_id.flatten().is_some();
        SceneRepository::update(pool, scene_id, user_id, input)
            .await
            .map_err(|error| map_scene_write_error(error, has_location))
    }

    pub async fn delete_scene(
        pool: &PgPool,
        scene_id: Uuid,
        user_id: Uuid,
    ) -> Result<(), SceneServiceError> {
        let deleted = SceneRepository::delete(pool, scene_id, user_id).await?;

        if deleted {
            Ok(())
        } else {
            Err(SceneServiceError::NotFound)
        }
    }
}

fn map_scene_write_error(error: sqlx::Error, has_location: bool) -> SceneServiceError {
    if has_location
        && error
            .as_database_error()
            .and_then(|database_error| database_error.constraint())
            == Some("scenes_project_location_fk")
    {
        return SceneServiceError::InvalidLocation;
    }

    match error {
        sqlx::Error::RowNotFound => SceneServiceError::Unauthorized,
        error => SceneServiceError::DatabaseError(error),
    }
}
