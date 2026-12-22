//go:build unit

package service

import (
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/require"
	"github.com/tidwall/gjson"
)

func TestCreateTestPayload_Temperature(t *testing.T) {
	tests := []struct {
		model           string
		wantTemperature bool
	}{
		{model: "claude-sonnet-4-6", wantTemperature: true},
		{model: "claude-opus-4-6", wantTemperature: true},
		{model: "claude-sonnet-5-5", wantTemperature: true},
		{model: "claude-haiku-5-5", wantTemperature: true},
		{model: "claude-opus-4-7", wantTemperature: false},
		{model: "claude-opus-4-8", wantTemperature: false},
		{model: "claude-opus-5-6", wantTemperature: false},
		{model: "claude-sonnet-5-6", wantTemperature: false},
		{model: "claude-opus-5-5", wantTemperature: false},
		{model: "claude-fable-5-2", wantTemperature: false},
		{model: "claude-mythos-5-2", wantTemperature: false},
	}
	for _, tt := range tests {
		t.Run(tt.model, func(t *testing.T) {
			payload, err := createTestPayload(tt.model, "")
			require.NoError(t, err)

			temperature, present := payload["temperature"]
			require.Equal(t, tt.wantTemperature, present)
			if tt.wantTemperature {
				require.Equal(t, 1, temperature)
			}
			require.Equal(t, tt.model, payload["model"])
		})
	}
}

func TestBuildBedrockTestPayload_Temperature(t *testing.T) {
	tests := []struct {
		model           string
		wantTemperature bool
	}{
		{model: "us.anthropic.claude-sonnet-4-6", wantTemperature: true},
		{model: "us.anthropic.claude-opus-4-8-v1", wantTemperature: false},
		{model: "global.anthropic.claude-opus-5-6", wantTemperature: false},
		{model: "global.anthropic.claude-sonnet-5-6", wantTemperature: false},
	}
	for _, tt := range tests {
		t.Run(tt.model, func(t *testing.T) {
			_, present := buildBedrockTestPayload(tt.model, "")["temperature"]
			require.Equal(t, tt.wantTemperature, present)
		})
	}
}

// payloadJSON 把测试载荷序列化成 JSON，便于按上游真实字段路径取值。
func payloadJSON(t *testing.T, payload map[string]any) string {
	t.Helper()
	raw, err := json.Marshal(payload)
	require.NoError(t, err)
	return string(raw)
}

// TestAccountTestPayloads_CustomPrompt 覆盖管理台自定义提示词在各测试载荷中的落点。
func TestAccountTestPayloads_CustomPrompt(t *testing.T) {
	const prompt = "请只回复 OK"

	claude, err := createTestPayload("claude-sonnet-4-6", prompt)
	require.NoError(t, err)
	require.Equal(t, prompt, gjson.Get(payloadJSON(t, claude), "messages.0.content.0.text").String())
	require.NotEmpty(t, gjson.Get(payloadJSON(t, claude), "messages.0.content.0.cache_control").Raw, "Claude 载荷仍需保留 cache_control")

	bedrock := buildBedrockTestPayload("us.anthropic.claude-sonnet-4-6", prompt)
	require.Equal(t, prompt, gjson.Get(payloadJSON(t, bedrock), "messages.0.content.0.text").String())

	responses := createOpenAITestPayload("gpt-6.3-astra", false, prompt)
	require.Equal(t, prompt, gjson.Get(payloadJSON(t, responses), "input.0.content.0.text").String())

	chat := createOpenAIChatCompletionsTestPayload("gpt-6.3-astra", prompt)
	require.Equal(t, prompt, gjson.Get(payloadJSON(t, chat), "messages.0.content").String())
}

// TestAccountTestPayloads_EmptyPromptFallsBackToDefault 确认留空（含纯空白）时沿用默认 "hi"。
func TestAccountTestPayloads_EmptyPromptFallsBackToDefault(t *testing.T) {
	claude, err := createTestPayload("claude-sonnet-4-6", "   ")
	require.NoError(t, err)
	require.Equal(t, defaultAccountTestTextPrompt, gjson.Get(payloadJSON(t, claude), "messages.0.content.0.text").String())

	bedrock := buildBedrockTestPayload("us.anthropic.claude-sonnet-4-6", "")
	require.Equal(t, defaultAccountTestTextPrompt, gjson.Get(payloadJSON(t, bedrock), "messages.0.content.0.text").String())

	responses := createOpenAITestPayload("gpt-6.3-astra", false, "")
	require.Equal(t, defaultAccountTestTextPrompt, gjson.Get(payloadJSON(t, responses), "input.0.content.0.text").String())

	chat := createOpenAIChatCompletionsTestPayload("gpt-6.3-astra", "")
	require.Equal(t, defaultAccountTestTextPrompt, gjson.Get(payloadJSON(t, chat), "messages.0.content").String())
}
