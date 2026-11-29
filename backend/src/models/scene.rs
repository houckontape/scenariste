use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

fn deserialize_nullable<'de, D, T>(deserializer: D) -> Result<Option<Option<T>>, D::Error>
where
    D: serde::Deserializer<'de>,
    T: Deserialize<'de>,
{
    Option::<T>::deserialize(deserializer).map(Some)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "scene_setting", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SceneSetting {
    Int,
    Ext,
    IntExt,
}

impl SceneSetting {
    pub fn all() -> Vec<Self> {
        vec![Self::Int, Self::Ext, Self::IntExt]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "scene_time_of_day", rename_all = "SCREAMING_SNAKE_CASE")]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SceneTimeOfDay {
    Day,
    Night,
    Morning,
    Evening,
    Dawn,
    Dusk,
}

impl SceneTimeOfDay {
    pub fn all() -> Vec<Self> {
        vec![
            Self::Day,
            Self::Night,
            Self::Morning,
            Self::Evening,
            Self::Dawn,
            Self::Dusk,
        ]
    }
}

#[derive(Debug, FromRow, Serialize, Deserialize)]
pub struct Scene {
    pub id: Uuid,
    pub act_id: Uuid,
    pub project_id: Uuid,
    pub position: i32,
    pub setting: SceneSetting,
    pub location: String,
    pub location_id: Option<Uuid>,
    pub time_of_day: SceneTimeOfDay,
    pub content: String,
    pub note: Option<String>,
    pub shooting_technique_id: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct CreateSceneInput {
    pub act_id: Uuid,
    pub project_id: Uuid,
    pub position: i32,
    pub setting: SceneSetting,
    pub location: String,
    pub location_id: Option<Uuid>,
    pub time_of_day: SceneTimeOfDay,
    pub content: Option<String>,
    pub note: Option<String>,
    pub shooting_technique_id: Option<Uuid>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateSceneInput {
    pub act_id: Option<Uuid>,
    pub position: Option<i32>,
    pub setting: Option<SceneSetting>,
    pub location: Option<String>,
    #[serde(default, deserialize_with = "deserialize_nullable")]
    pub location_id: Option<Option<Uuid>>,
    pub time_of_day: Option<SceneTimeOfDay>,
    pub content: Option<String>,
    #[serde(default, deserialize_with = "deserialize_nullable")]
    pub note: Option<Option<String>>,
    #[serde(default, deserialize_with = "deserialize_nullable")]
    pub shooting_technique_id: Option<Option<Uuid>>,
}

#[cfg(test)]
mod tests {
    use super::UpdateSceneInput;

    #[test]
    fn update_scene_distinguishes_omitted_and_cleared_optional_fields() {
        let omitted: UpdateSceneInput = serde_json::from_str("{}").unwrap();
        let cleared: UpdateSceneInput = serde_json::from_str(
            r#"{"note":null,"shooting_technique_id":null,"location_id":null}"#,
        )
        .unwrap();
        let provided: UpdateSceneInput = serde_json::from_str(
            r#"{"note":"À vérifier","shooting_technique_id":"00000000-0000-0000-0000-000000000001","location_id":"00000000-0000-0000-0000-000000000002"}"#,
        )
        .unwrap();

        assert_eq!(omitted.note, None);
        assert_eq!(cleared.note, Some(None));
        assert_eq!(provided.note, Some(Some("À vérifier".to_string())));
        assert_eq!(omitted.shooting_technique_id, None);
        assert_eq!(cleared.shooting_technique_id, Some(None));
        assert_eq!(omitted.location_id, None);
        assert_eq!(cleared.location_id, Some(None));
        assert_eq!(
            provided.shooting_technique_id.unwrap().unwrap().to_string(),
            "00000000-0000-0000-0000-000000000001"
        );
        assert_eq!(
            provided.location_id.unwrap().unwrap().to_string(),
            "00000000-0000-0000-0000-000000000002"
        );
    }
}
