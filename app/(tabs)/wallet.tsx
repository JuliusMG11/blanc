import { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { colors, spacing, typography } from '@/constants/theme';
import { getWallet } from '@/lib/api/wallets';
import { getMyTransactions } from '@/lib/api/transactions';
import { getMyPayouts, requestPayout } from '@/lib/api/payouts';
import { formatPrice } from '@/lib/utils/formatPrice';
import { formatDate } from '@/lib/utils/formatDate';
import type { Database } from '@/lib/types/database.types';

type Transaction = Database['public']['Tables']['transactions']['Row'];
type Payout = Database['public']['Tables']['payouts']['Row'];

const WalletScreen = () => {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);

  const fetchData = useCallback(async () => {
    const [wallet, txns, pays] = await Promise.all([
      getWallet(),
      getMyTransactions(),
      getMyPayouts(),
    ]);
    setBalance(wallet?.balance ?? 0);
    setTransactions(txns);
    setPayouts(pays);
    setRefreshing(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePayout = () => {
    if (balance < 20) {
      Alert.alert('Insufficient balance', 'Minimum payout amount is $20');
      return;
    }
    Alert.alert('Request payout', `Withdraw ${formatPrice(balance)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setPayoutLoading(true);
          try {
            await requestPayout(balance);
            await fetchData();
          } catch (e: unknown) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Try again');
          } finally {
            setPayoutLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); fetchData(); }}
          tintColor={colors.primary}
        />
      }
    >
      <Text style={styles.heading}>Wallet</Text>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available balance</Text>
        <Text style={styles.balanceAmount}>{formatPrice(balance)}</Text>
        <Button
          label="Request payout"
          onPress={handlePayout}
          loading={payoutLoading}
          disabled={balance < 20}
        />
      </View>

      <Text style={styles.sectionTitle}>Transactions</Text>
      {transactions.length === 0 ? (
        <Text style={styles.empty}>No transactions yet</Text>
      ) : (
        transactions.map((tx) => (
          <View key={tx.id} style={styles.row}>
            <Text style={styles.rowDate}>{formatDate(tx.created_at)}</Text>
            <Text style={styles.rowAmount}>{formatPrice(tx.net_amount)}</Text>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Payouts</Text>
      {payouts.length === 0 ? (
        <Text style={styles.empty}>No payouts yet</Text>
      ) : (
        payouts.map((p) => (
          <View key={p.id} style={styles.row}>
            <Text style={styles.rowDate}>{formatDate(p.created_at)}</Text>
            <Text style={styles.rowAmount}>{formatPrice(p.amount)}</Text>
            <Badge status={p.status} />
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  heading: { ...typography.heading2, color: colors.foreground },
  balanceCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'center',
  },
  balanceLabel: { ...typography.caption, color: colors.muted },
  balanceAmount: { ...typography.price, color: colors.foreground },
  sectionTitle: {
    ...typography.heading3,
    color: colors.foreground,
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowDate: { ...typography.caption, color: colors.muted, flex: 1 },
  rowAmount: { ...typography.bodyBold, color: colors.foreground, marginRight: spacing.sm },
  empty: { ...typography.body, color: colors.muted },
});

export default WalletScreen;
