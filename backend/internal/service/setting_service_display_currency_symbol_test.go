//go:build unit

package service

import (
	"context"
	"testing"

	"github.com/Wei-Shaw/sub2api/internal/config"
	"github.com/stretchr/testify/require"
)

func TestNormalizeDisplayCurrencySymbol(t *testing.T) {
	tests := []struct {
		name string
		in   string
		want string
	}{
		{name: "空值回退默认符号", in: "   ", want: DefaultDisplayCurrencySymbol},
		{name: "保留配置的符号", in: "¥", want: "¥"},
		{name: "去掉首尾空白", in: "  US$  ", want: "US$"},
		{name: "超长输入截断到 8 个字符", in: "0123456789", want: "01234567"},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			require.Equal(t, tc.want, normalizeDisplayCurrencySymbol(tc.in))
		})
	}
}

// TestGetPublicSettings_DisplayCurrencySymbol 未配置时公开设置回退默认 $，
// 配置后按归一化结果下发，前端据此渲染余额/额度金额。
func TestGetPublicSettings_DisplayCurrencySymbol(t *testing.T) {
	svc := NewSettingService(&settingPublicRepoStub{values: map[string]string{}}, &config.Config{})
	settings, err := svc.GetPublicSettings(context.Background())
	require.NoError(t, err)
	require.Equal(t, DefaultDisplayCurrencySymbol, settings.DisplayCurrencySymbol)

	svc = NewSettingService(&settingPublicRepoStub{values: map[string]string{
		SettingKeyDisplayCurrencySymbol: "  ¥  ",
	}}, &config.Config{})
	settings, err = svc.GetPublicSettings(context.Background())
	require.NoError(t, err)
	require.Equal(t, "¥", settings.DisplayCurrencySymbol)
}

// TestUpdateSettings_PersistsDisplayCurrencySymbol 后台保存后必须落库（归一化后），
// 否则设置项改了在前端也不会生效（同类漏写 bug 见 setting_service_user_error_persist_test.go）。
func TestUpdateSettings_PersistsDisplayCurrencySymbol(t *testing.T) {
	repo := &bmUpdateRepoStub{}
	svc := NewSettingService(repo, &config.Config{})

	require.NoError(t, svc.UpdateSettings(context.Background(), &SystemSettings{DisplayCurrencySymbol: " ¥ "}))
	require.Equal(t, "¥", repo.updates[SettingKeyDisplayCurrencySymbol])

	require.NoError(t, svc.UpdateSettings(context.Background(), &SystemSettings{DisplayCurrencySymbol: ""}))
	require.Equal(t, DefaultDisplayCurrencySymbol, repo.updates[SettingKeyDisplayCurrencySymbol])
}
