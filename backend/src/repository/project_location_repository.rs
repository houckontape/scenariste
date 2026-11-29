use crate::models::project_location::ProjectLocation;
use sqlx::PgPool;
use uuid::Uuid;

pub struct ProjectLocationRepository;

impl ProjectLocationRepository {
    pub async fn list_by_project(
        pool: &PgPool,
        project_id: Uuid,
        user_id: Uuid,
    ) -> Result<Vec<ProjectLocation>, sqlx::Error> {
        let locations = sqlx::query_as!(
            ProjectLocation,
            r#"
            SELECT location.id, location.project_id, location.name, location.description,
                   location.created_at, location.updated_at
            FROM project_locations AS location
            JOIN project_members AS member ON member.project_id = location.project_id
            WHERE location.project_id = $1 AND member.user_id = $2
            ORDER BY location.name ASC
            "#,
            project_id,
            user_id
        )
        .fetch_all(pool)
        .await?;

        Ok(locations)
    }

    pub async fn create(
        pool: &PgPool,
        project_id: Uuid,
        user_id: Uuid,
        name: String,
        description: Option<String>,
    ) -> Result<ProjectLocation, sqlx::Error> {
        let has_access = sqlx::query!(
            r#"
            SELECT 1 as "access!"
            FROM project_members
            WHERE project_id = $1 AND user_id = $2 AND role IN ('owner', 'write')
            "#,
            project_id,
            user_id
        )
        .fetch_optional(pool)
        .await?;

        if has_access.is_none() {
            return Err(sqlx::Error::RowNotFound);
        }

        let location = sqlx::query_as!(
            ProjectLocation,
            r#"
            INSERT INTO project_locations (project_id, name, description)
            VALUES ($1, $2, $3)
            RETURNING id, project_id, name, description, created_at, updated_at
            "#,
            project_id,
            name,
            description
        )
        .fetch_one(pool)
        .await?;

        Ok(location)
    }
}
